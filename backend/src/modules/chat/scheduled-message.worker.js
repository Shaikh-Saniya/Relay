import { Conversation } from "../../models/conversation.js";
import { Message } from "../../models/message.js";
import { Notification } from "../../models/notification.js";
import { ScheduledMessage } from "../../models/scheduled-message.js";
import { User } from "../../models/user.js";
import { AppError } from "../../utils/app-error.js";
import { createMessageNotifications } from "../notifications/service.js";
import { deliverMessageToConversation } from "./delivery.js";
import {
  getPopulatedMessage,
  sendMessage
} from "./service.js";
import { getPopulatedScheduledMessage } from "./scheduled-message.service.js";

const DEFAULT_POLL_MS = 5000;
const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_STALE_MS = 60000;
const MAX_BATCH_PER_TICK = 100;

let workerInterval = null;
let isRunning = false;
let hasStartedOnce = false;

const parsePositiveInteger = (value, fallback, minimum = 1) => {
  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed < minimum) {
    return fallback;
  }

  return parsed;
};

const getPollIntervalMs = () =>
  parsePositiveInteger(
    process.env.SCHEDULED_MESSAGE_POLL_MS,
    DEFAULT_POLL_MS,
    1000
  );

const getMaxAttempts = () =>
  parsePositiveInteger(
    process.env.SCHEDULED_MESSAGE_MAX_ATTEMPTS,
    DEFAULT_MAX_ATTEMPTS,
    1
  );

const getStaleMs = () =>
  parsePositiveInteger(
    process.env.SCHEDULED_MESSAGE_STALE_MS,
    DEFAULT_STALE_MS,
    1000
  );

const getErrorMessage = (error) => {
  const message =
    error?.response?.data?.message ||
    error?.message ||
    "Unable to send scheduled message";

  return String(message).slice(0, 500);
};

const emitScheduledUpdate = async (io, recordId, senderId) => {
  if (!io) return;

  try {
    const populated = await getPopulatedScheduledMessage(recordId);

    if (populated) {
      io.to(`user:${senderId.toString()}`).emit(
        "scheduled-message:updated",
        populated
      );
    }
  } catch (error) {
    console.error("Unable to emit scheduled message update:", error);
  }
};

const recoverStaleProcessing = async (io, includeAll = false) => {
  const filter = { status: "processing" };

  if (!includeAll) {
    const cutoff = new Date(Date.now() - getStaleMs());

    filter.$or = [
      { processingAt: null },
      { processingAt: { $lte: cutoff } }
    ];
  }

  const staleRecords = await ScheduledMessage.find(filter).limit(50);

  for (const staleRecord of staleRecords) {
    const recovered = await ScheduledMessage.findOneAndUpdate(
      {
        _id: staleRecord._id,
        status: "processing"
      },
      {
        $set: {
          status: "scheduled",
          processingAt: null,
          nextAttemptAt: new Date(),
          lastError: "Previous processing attempt was interrupted"
        }
      },
      { returnDocument: "after" }
    );

    if (recovered) {
      await emitScheduledUpdate(
        io,
        recovered._id,
        staleRecord.sender
      );
    }
  }
};

const markScheduledMessageSent = async (
  record,
  message,
  io
) => {
  const updated = await ScheduledMessage.findOneAndUpdate(
    {
      _id: record._id,
      status: "processing"
    },
    {
      $set: {
        status: "sent",
        sentMessageId: message._id,
        sentAt: new Date(),
        processingAt: null,
        nextAttemptAt: null,
        failedAt: null,
        lastError: null
      }
    },
    { returnDocument: "after" }
  );

  if (updated) {
    await emitScheduledUpdate(io, updated._id, record.sender);
  }
};

const handleScheduledFailure = async (record, error, io) => {
  const errorMessage = getErrorMessage(error);
  const isPermanentFailure =
    Number.isInteger(error?.statusCode) &&
    error.statusCode >= 400 &&
    error.statusCode < 500;

  const shouldRetry =
    !isPermanentFailure && record.attempts < getMaxAttempts();

  const updates = shouldRetry
    ? {
        status: "scheduled",
        processingAt: null,
        lastError: errorMessage,
        failedAt: null,
        nextAttemptAt: new Date(
          Date.now() +
            Math.min(60000, 5000 * Math.max(record.attempts, 1))
        )
      }
    : {
        status: "failed",
        processingAt: null,
        lastError: errorMessage,
        failedAt: new Date(),
        nextAttemptAt: null
      };

  const updated = await ScheduledMessage.findOneAndUpdate(
    {
      _id: record._id,
      status: "processing"
    },
    { $set: updates },
    { returnDocument: "after" }
  );

  if (updated) {
    await emitScheduledUpdate(io, updated._id, record.sender);
  }
};

const buildMediaFromRecord = (record) => {
  if (record.messageType === "gif" && record.attachment?.url) {
    return {
      gif: {
        url: record.attachment.url,
        title: record.attachment.fileName || "gif"
      }
    };
  }

  if (record.messageType === "sticker" && record.attachment?.url) {
    return {
      sticker: {
        url: record.attachment.url
      }
    };
  }

  return undefined;
};

const processScheduledRecord = async (record, io) => {
  const senderExists = await User.exists({ _id: record.sender });

  if (!senderExists) {
    throw new AppError(400, "Sender account no longer exists");
  }

  const conversation = await Conversation.findOne({
    _id: record.conversation,
    participants: record.sender
  })
    .select("_id")
    .lean();

  if (!conversation) {
    throw new AppError(
      404,
      "Conversation is no longer available to the sender"
    );
  }

  const isTextMessage = record.messageType === "text";
  const media = buildMediaFromRecord(record);

  let message;
  let recoveredDuplicate = false;

  try {
    message = await sendMessage(
      record.sender,
      record.conversation,
      isTextMessage ? record.text : undefined,
      record.replyTo || null,
      media,
      { scheduledMessageId: record._id }
    );
  } catch (error) {
    if (error?.code !== 11000) {
      throw error;
    }

    const existingMessage = await Message.findOne({
      scheduledMessage: record._id
    })
      .select("_id")
      .lean();

    if (!existingMessage) {
      throw error;
    }

    message = await getPopulatedMessage(existingMessage._id);

    if (!message) {
      throw error;
    }

    recoveredDuplicate = true;
  }

  if (!message) {
    throw new Error("Unable to create scheduled message");
  }

  if (recoveredDuplicate) {
    await Conversation.findByIdAndUpdate(record.conversation, {
      $set: { lastMessage: message._id }
    });

    if (io) {
      io.to(`conversation:${record.conversation}`).emit(
        "message:new",
        message
      );
    }

    const alreadyNotified = await Notification.exists({
      message: message._id
    });

    if (!alreadyNotified) {
      await createMessageNotifications(
        io,
        record.conversation,
        message
      );
    }
  } else {
    await deliverMessageToConversation(
      io,
      record.conversation,
      message
    );
  }

  await markScheduledMessageSent(record, message, io);
};

export const processDueScheduledMessages = async (
  io,
  { recoverAllProcessing = false } = {}
) => {
  if (isRunning) {
    return { processed: 0, skipped: true };
  }

  isRunning = true;
  let processed = 0;

  try {
    await recoverStaleProcessing(io, recoverAllProcessing);

    for (
      let index = 0;
      index < MAX_BATCH_PER_TICK;
      index += 1
    ) {
      const now = new Date();

      const record = await ScheduledMessage.findOneAndUpdate(
        {
          status: "scheduled",
          scheduledAt: { $lte: now },
          $or: [
            { nextAttemptAt: null },
            { nextAttemptAt: { $lte: now } }
          ]
        },
        {
          $set: {
            status: "processing",
            processingAt: now,
            lastAttemptAt: now,
            nextAttemptAt: null
          },
          $inc: { attempts: 1 }
        },
        {
          sort: { scheduledAt: 1 },
          returnDocument: "after"
        }
      ).lean();

      if (!record) break;

      processed += 1;

      try {
        await processScheduledRecord(record, io);
      } catch (error) {
        console.error("Scheduled message delivery failed:", error);

        try {
          await handleScheduledFailure(record, error, io);
        } catch (failureError) {
          console.error(
            "Unable to record scheduled message failure:",
            failureError
          );
        }
      }
    }
  } finally {
    isRunning = false;
  }

  return { processed, skipped: false };
};

export const stopScheduledMessageWorker = () => {
  if (workerInterval) {
    clearInterval(workerInterval);
    workerInterval = null;
  }

  hasStartedOnce = false;
};

export const startScheduledMessageWorker = (io) => {
  stopScheduledMessageWorker();

  const runTick = () => {
    const isFirstRun = !hasStartedOnce;
    hasStartedOnce = true;

    processDueScheduledMessages(io, {
      recoverAllProcessing: isFirstRun
    }).catch((error) => {
      console.error("Scheduled message worker error:", error);
    });
  };

  runTick();

  workerInterval = setInterval(runTick, getPollIntervalMs());
  workerInterval.unref?.();

  console.log("Scheduled message worker started");

  return stopScheduledMessageWorker;
};
