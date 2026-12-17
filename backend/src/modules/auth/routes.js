import { Router } from "express";

import {
  register,
  login,
  logout
} from "./controller.js";

import { authenticate } from "../../middleware/auth.js";

const router = Router();

router.post("/register", register);

router.post("/login", login);

router.post("/logout", logout);

router.get("/me", authenticate, (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user
  });
});

export default router;