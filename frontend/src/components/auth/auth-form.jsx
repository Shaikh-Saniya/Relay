
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";

export default function AuthForm({ mode }) {
  const router = useRouter();

  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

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
    <form onSubmit={handleSubmit} className="space-y-5">

      {isRegister && (
        <>
          <div>
            <label className="mb-2 block text-sm font-medium">
              Full Name
            </label>

            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={2}
              maxLength={60}
              className="w-full rounded-lg border border-[#30274a] bg-sd-input p-3 outline-none text-sd-text focus:border-sd-primary"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-sd-text">
              Username
            </label>

            <input
              type="text"
              placeholder="Choose a username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
              minLength={3}
              maxLength={30}
              pattern="[a-zA-Z0-9_]+"
              className="w-full rounded-lg border border-[#30274a] bg-sd-input p-3 outline-none text-sd-text focus:border-sd-primary"
            />
          </div>
        </>
      )}

      <div>
        <label className="mb-2 block text-sm font-medium">
          Email Address
        </label>

        <input
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          maxLength={254}
          className="w-full rounded-lg border border-[#30274a] p-3 outline-none focus:border-sd-primary"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium">
          Password
        </label>

        <input
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={isRegister ? 8 : 1}
          maxLength={128}
          className="w-full rounded-lg border border-[#30274a] p-3 outline-none focus:border-sd-primary"
        />
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-sd-primary p-3 font-semibold text-white transition hover:bg-sd-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading
          ? "Please wait..."
          : isRegister
            ? "Create Account"
            : "Login"}
      </button>

      <p className="text-center text-sm text-gray-600">
        {isRegister
          ? "Already have an account?"
          : "Don't have an account?"}

        {" "}

        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-semibold text-green-700 hover:underline"
        >
          {isRegister ? "Login" : "Register"}
        </Link>
      </p>

    </form>
  );
}
