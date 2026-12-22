"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { Icon } from "@/components/ui/icons";

const inputClass =
  "w-full rounded-[12px] border border-sd-border bg-sd-input px-4 py-3 text-sm text-sd-text outline-none transition-colors placeholder:text-sd-faint focus:border-sd-primary";

const labelClass = "mb-2 block text-xs font-semibold text-sd-muted";

export default function AuthForm({ mode }) {
  const router = useRouter();

  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      if (isRegister) {
        await register({
          name,
          username,
          email,
          password
        });
      } else {
        await login({
          email,
          password
        });
      }

      router.replace("/chat");
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isRegister && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="auth-name" className={labelClass}>
              Full Name
            </label>
            <input
              id="auth-name"
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={2}
              maxLength={60}
              autoComplete="name"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="auth-username" className={labelClass}>
              Username
            </label>
            <input
              id="auth-username"
              type="text"
              placeholder="Choose a username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
              minLength={3}
              maxLength={30}
              pattern="[a-zA-Z0-9_]+"
              autoComplete="username"
              className={inputClass}
            />
          </div>
        </div>
      )}

      <div>
        <label htmlFor="auth-email" className={labelClass}>
          Email Address
        </label>
        <input
          id="auth-email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          maxLength={254}
          autoComplete="email"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="auth-password" className={labelClass}>
          Password
        </label>
        <div className="relative">
          <input
            id="auth-password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={isRegister ? 8 : 1}
            maxLength={128}
            autoComplete={isRegister ? "new-password" : "current-password"}
            className={`${inputClass} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            title={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-sd-muted transition-colors hover:text-sd-pink min-h-[44px] min-w-[44px]"
          >
            <Icon
              name={showPassword ? "eyeOff" : "eye"}
              size={18}
              className="pointer-events-none"
            />
          </button>
        </div>
        {isRegister && (
          <p className="mt-1.5 text-[11px] text-sd-faint">
            Use at least 8 characters.
          </p>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-[12px] border border-sd-danger/35 bg-sd-danger/10 px-3.5 py-2.5 text-sm text-[#f7a3b7]"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="sd-grad-primary mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-[13px] text-sm font-semibold text-[var(--on-accent)] shadow-[0_10px_26px_rgba(255,138,122,0.3)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 min-h-[44px]"
      >
        {loading
          ? "Please wait..."
          : isRegister
            ? "Create Account"
            : "Login"}
        {!loading && <span aria-hidden="true">→</span>}
      </button>

      <p className="pt-1 text-center text-sm text-sd-muted">
        {isRegister
          ? "Already have an account?"
          : "Don't have an account?"}{" "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-semibold text-sd-pink transition-colors hover:text-[#f7bdd6] hover:underline"
        >
          {isRegister ? "Login" : "Register"}
        </Link>
      </p>
    </form>
  );
}
