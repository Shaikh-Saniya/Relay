import { zod } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),

  username: zod
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/),

  email: zod.string().trim().email().max(254),

  password: zod.string().min(8).max(128)
});

export const loginSchema = zod.object({
  email: zod.string().trim().email(),

  password: zod.string().min(1).max(128)
});