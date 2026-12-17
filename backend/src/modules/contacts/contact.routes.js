
import express from "express";
import { authenticate } from "../../middleware/auth.js";

import {
  addContactController,
  getContactsController,
  removeContactController
} from "./contact.controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/", getContactsController);

router.post("/", addContactController);

router.delete("/:contactUserId", removeContactController);

export default router;
