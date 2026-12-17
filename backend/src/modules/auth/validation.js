import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),

  username: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/),

  email: z.string().trim().email().max(254),

  password: z.string().min(8).max(128)
});

export const loginSchema = z.object({
  email: z.string().trim().email(),

  password: z.string().min(1).max(128)
});