import express from "express";

import { authenticate } from "../../middleware/auth.js";
import {
  getBroadcastListsController,
  createBroadcastListController,
  updateBroadcastListController,
  deleteBroadcastListController,
  sendBroadcastController
} from "./broadcast.controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/lists", getBroadcastListsController);
router.post("/lists", createBroadcastListController);
router.patch("/lists/:listId", updateBroadcastListController);
router.delete("/lists/:listId", deleteBroadcastListController);

router.post("/send", sendBroadcastController);

export default router;
