import {
  getBroadcastLists,
  createBroadcastList,
  updateBroadcastList,
  deleteBroadcastList,
  sendBroadcast
} from "./broadcast.service.js";

const handleError = (error, res) => {
  console.error(error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode
      ? error.message
      : "Internal server error"
  });
};

export const getBroadcastListsController = async (req, res) => {
  try {
    const lists = await getBroadcastLists(req.user.id);

    res.json({
      success: true,
      count: lists.length,
      lists
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const createBroadcastListController = async (
  req,
  res
) => {
  try {
    const list = await createBroadcastList(
      req.user.id,
      req.body
    );

    res.status(201).json({
      success: true,
      list
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const updateBroadcastListController = async (
  req,
  res
) => {
  try {
    const list = await updateBroadcastList(
      req.user.id,
      req.params.listId,
      req.body
    );

    res.json({
      success: true,
      list
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const deleteBroadcastListController = async (
  req,
  res
) => {
  try {
    const result = await deleteBroadcastList(
      req.user.id,
      req.params.listId
    );

    res.json({
      success: true,
      message: result.message
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const sendBroadcastController = async (req, res) => {
  try {
    const broadcast = await sendBroadcast(
      req.user.id,
      req.body,
      req.app.get("io")
    );

    res
      .status(broadcast.alreadyProcessed ? 200 : 201)
      .json({
        success: true,
        broadcast
      });
  } catch (error) {
    handleError(error, res);
  }
};
