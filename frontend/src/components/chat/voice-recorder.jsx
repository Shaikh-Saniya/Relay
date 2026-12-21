"use client";

import { useEffect, useRef, useState } from "react";

const MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4"
];

const formatDuration = (milliseconds) => {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

export default function VoiceRecorder({
  onSend,
  onCancel,
  isUploading = false
}) {
  const [recordingState, setRecordingState] = useState("idle");
  const [durationMs, setDurationMs] = useState(0);
  const [audioUrl, setAudioUrl] = useState("");
  const [recordedFile, setRecordedFile] = useState(null);
  const [error, setError] = useState("");

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const intervalRef = useRef(null);
  const recordingStartedAtRef = useRef(0);
  const accumulatedMsRef = useRef(0);
  const audioUrlRef = useRef("");

  const stopTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const stopMicrophone = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const clearAudioUrl = () => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = "";
    }
    setAudioUrl("");
  };

  const startTimer = () => {
    recordingStartedAtRef.current = Date.now();
    stopTimer();

    intervalRef.current = setInterval(() => {
      setDurationMs(
        accumulatedMsRef.current +
          (Date.now() - recordingStartedAtRef.current)
      );
    }, 250);
  };

  const startRecording = async () => {
    try {
      setError("");

      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error("Voice recording is not supported by this browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });
      streamRef.current = stream;

      const mimeType = MIME_CANDIDATES.find((type) =>
        MediaRecorder.isTypeSupported(type)
      );

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      chunksRef.current = [];
      accumulatedMsRef.current = 0;
      setDurationMs(0);
      setRecordedFile(null);
      clearAudioUrl();

      recorder.ondataavailable = (event) => {
        if (event.data?.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        setError("Recording failed. Please try again.");
        stopTimer();
        stopMicrophone();
        setRecordingState("idle");
      };

      recorder.onstop = () => {
        stopTimer();
        stopMicrophone();

        const blobType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: blobType });

        if (!blob.size) {
          setError("No audio was recorded. Please try again.");
          setRecordingState("idle");
          return;
        }

        const extension = blobType.includes("ogg")
          ? "ogg"
          : blobType.includes("mp4")
            ? "m4a"
            : "webm";

        const file = new File(
          [blob],
          `voice-message-${Date.now()}.${extension}`,
          { type: blobType }
        );

        const nextUrl = URL.createObjectURL(blob);
        audioUrlRef.current = nextUrl;
        setAudioUrl(nextUrl);
        setRecordedFile(file);
        setRecordingState("preview");
      };

      recorder.start(250);
      setRecordingState("recording");
      startTimer();
    } catch (err) {
      stopMicrophone();
      setError(
        err.name === "NotAllowedError"
          ? "Microphone permission was denied."
          : err.message || "Unable to start voice recording."
      );
      setRecordingState("idle");
    }
  };

  const pauseRecording = () => {
    const recorder = recorderRef.current;

    if (!recorder || recorder.state !== "recording") return;

    accumulatedMsRef.current +=
      Date.now() - recordingStartedAtRef.current;

    recorder.pause();
    stopTimer();
    setDurationMs(accumulatedMsRef.current);
    setRecordingState("paused");
  };

  const resumeRecording = () => {
    const recorder = recorderRef.current;

    if (!recorder || recorder.state !== "paused") return;

    recorder.resume();
    setRecordingState("recording");
    startTimer();
  };

  const stopRecording = () => {
    const recorder = recorderRef.current;

    if (!recorder || recorder.state === "inactive") return;

    if (recorder.state === "recording") {
      accumulatedMsRef.current +=
        Date.now() - recordingStartedAtRef.current;
    }

    stopTimer();
    setDurationMs(accumulatedMsRef.current);
    recorder.stop();
  };

  const discardRecording = () => {
    const recorder = recorderRef.current;

    stopTimer();

    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = null;
      recorder.stop();
    }

    stopMicrophone();
    chunksRef.current = [];
    recorderRef.current = null;
    accumulatedMsRef.current = 0;
    setDurationMs(0);
    setRecordedFile(null);
    clearAudioUrl();
    setRecordingState("idle");
    setError("");
  };

  const sendRecording = async () => {
    if (!recordedFile || isUploading) return;

    try {
      setError("");
      await onSend(recordedFile);
      discardRecording();
      onCancel?.();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to send voice message."
      );
    }
  };

  useEffect(() => {
    return () => {
      stopTimer();

      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }

      stopMicrophone();

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              recordingState === "recording"
                ? "animate-pulse bg-sd-danger"
                : recordingState === "paused"
                  ? "bg-sd-warning"
                  : "bg-sd-muted"
            }`}
          />
          <span className="text-sm font-medium text-sd-text">
            {recordingState === "recording"
              ? "Recording"
              : recordingState === "paused"
                ? "Recording paused"
                : recordingState === "preview"
                  ? "Voice message preview"
                  : "Voice recorder"}
          </span>
          <span className="font-mono text-sm text-sd-muted">
            {formatDuration(durationMs)}
          </span>
        </div>

        <button
          type="button"
          onClick={onCancel}
          disabled={isUploading}
          className="text-sm text-sd-muted hover:text-sd-text disabled:opacity-50"
        >
          Close
        </button>
      </div>

      {recordingState === "idle" && (
        <button
          type="button"
          onClick={startRecording}
          className="w-full rounded-[13px] sd-grad-primary px-4 py-3 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(189,74,126,0.28)] transition-all hover:brightness-110 disabled:opacity-50"
        >
          Start recording
        </button>
      )}

      {(recordingState === "recording" ||
        recordingState === "paused") && (
        <div className="flex flex-wrap gap-2">
          {recordingState === "recording" ? (
            <button
              type="button"
              onClick={pauseRecording}
              className="rounded-[10px] sd-grad-violet px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(107,81,168,0.28)] hover:brightness-110"
            >
              Pause
            </button>
          ) : (
            <button
              type="button"
              onClick={resumeRecording}
              className="rounded-lg sd-grad-primary px-4 py-2 text-sm font-semibold text-white hover:brightness-110"
            >
              Resume
            </button>
          )}

          <button
            type="button"
            onClick={stopRecording}
            className="rounded-[10px] bg-sd-raised px-4 py-2 text-sm font-semibold text-sd-text hover:bg-sd-raised-hover"
          >
            Stop
          </button>

          <button
            type="button"
            onClick={discardRecording}
            className="rounded-lg border border-sd-border px-4 py-2 text-sm text-sd-muted hover:bg-sd-icon"
          >
            Discard
          </button>
        </div>
      )}

      {recordingState === "preview" && audioUrl && (
        <>
          <audio controls src={audioUrl} className="w-full" />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={sendRecording}
              disabled={isUploading || !recordedFile}
              className="rounded-lg sd-grad-primary px-4 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
            >
              {isUploading ? "Sending..." : "Send voice message"}
            </button>
            <button
              type="button"
              onClick={discardRecording}
              disabled={isUploading}
              className="rounded-lg border border-sd-border px-4 py-2 text-sm text-sd-muted hover:bg-sd-icon disabled:opacity-50"
            >
              Discard
            </button>
          </div>
        </>
      )}

      {error && <p className="text-sm text-sd-danger">{error}</p>}
    </div>
  );
}
