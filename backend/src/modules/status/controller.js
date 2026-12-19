import {
  createStatus,
  getStatuses,
  recordStatusView,
  getStatusViewers,
  deleteStatus
} from "./service.js";

const handleError = (error, res) => {
  console.error(error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : "Internal server error"
  });
};

export const createStatusController = async (req, res) => {
  try {
    const status = await createStatus(req.user.id, {
      text: req.body?.text,
      file: req.file
    });

    res.status(201).json({ success: true, status });
  } catch (error) {
    handleError(error, res);
  }
};

export const getStatusesController = async (req, res) => {
  try {
    const groups = await getStatuses(req.user.id);

    res.json({ success: true, groups });
  } catch (error) {
    handleError(error, res);
  }
};

export const recordStatusViewController = async (req, res) => {
  try {
    const result = await recordStatusView(
      req.user.id,
      req.params.statusId
    );

    res.json(result);
  } catch (error) {
    handleError(error, res);
  }
};

export const getStatusViewersController = async (req, res) => {
  try {
    const viewers = await getStatusViewers(
      req.user.id,
      req.params.statusId
    );

    res.json({ success: true, viewers });
  } catch (error) {
    handleError(error, res);
  }
};

export const deleteStatusController = async (req, res) => {
  try {
    const result = await deleteStatus(
      req.user.id,
      req.params.statusId
    );

    res.json(result);
  } catch (error) {
    handleError(error, res);
  }
};
