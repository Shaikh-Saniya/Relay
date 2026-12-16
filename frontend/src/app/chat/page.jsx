
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";

export default function ChatPage() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);

  const loadCurrentUser = useAuthStore(
    (state) => state.loadCurrentUser
  );

  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  const handleLogout = async () => {
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Unable to logout. Please try again."
      );
    }
  };

  if (isLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>Checking your session...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">

      <section className="mx-auto max-w-3xl rounded-xl bg-white p-8 shadow">

        <h1 className="text-3xl font-bold text-gray-900">
          Welcome, {user.name}
        </h1>

        <p className="mt-3 text-gray-600">
          Username: @{user.username}
        </p>

        <p className="mt-1 text-gray-600">
          Email: {user.email}
        </p>

        <button
          onClick={handleLogout}
          className="mt-8 rounded-lg bg-red-600 px-6 py-3 font-semibold text-white hover:bg-red-700"
        >
          Logout
        </button>

      </section>

    </main>
  );
}
