
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";

export default function ChatPage() {
  const router = useRouter();

  // Authentication state
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const loadCurrentUser = useAuthStore(
    (state) => state.loadCurrentUser
  );
  const logout = useAuthStore((state) => state.logout);

  // Controls Chat List and New Contact screen
  const [showNewContact, setShowNewContact] = useState(false);

  // Load logged-in user
  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  // Redirect unauthenticated users
  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  // Logout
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
      <main className="flex min-h-screen items-center justify-center bg-[#0b0b0b] text-white">
        Checking your session...
      </main>
    );
  }

  return (
    <main className="flex h-screen overflow-hidden bg-[#0b0b0b] text-white">

      {/* Navigation Sidebar */}
      <aside className="flex w-[72px] shrink-0 flex-col items-center justify-between border-r border-[#252525] bg-[#111111] py-5">

        {/* Navigation Icons */}
        <div className="flex flex-col items-center gap-7">

          <button title="Chats" className="text-2xl text-white">
            ☰
          </button>

          <button title="Calls" className="text-2xl text-gray-500 hover:text-white">
            ☎
          </button>

          <button title="Status" className="text-2xl text-gray-500 hover:text-white">
            ◉
          </button>

          <button title="Communities" className="text-2xl text-gray-500 hover:text-white">
            ♧
          </button>

        </div>

        {/* Bottom Actions */}
        <div className="flex flex-col items-center gap-6">

          <button title="Settings" className="text-2xl text-gray-500 hover:text-white">
            ⚙
          </button>

          <button
            onClick={() => router.push("/profile")}
            title="Profile"
            className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-[#444444] bg-[#252525] text-lg font-semibold hover:border-green-500"
          >
            {user.avatar?.url ? (
              <img
                src={user.avatar.url}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : (
              user.name?.charAt(0).toUpperCase()
            )}
          </button>

        </div>
      </aside>

      {/* Main Application Area */}
      <section className="flex min-w-0 flex-1">

        {/* Left Panel */}
        <aside className="flex w-[34%] min-w-[280px] max-w-[420px] shrink-0 flex-col border-r border-[#252525] bg-[#111111]">

          {/* Header */}
          <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#252525] px-5">

            <h1 className="text-xl font-semibold">
              {showNewContact ? "New Contact" : "Chats"}
            </h1>

            <div className="flex items-center gap-3">

              {!showNewContact && (
                <button
                  onClick={() => setShowNewContact(true)}
                  title="New Chat"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-2xl text-gray-400 transition hover:bg-[#252525] hover:text-white"
                >
                  ✎
                </button>
              )}

              <span className="max-w-[110px] truncate text-sm text-gray-400">
                {user.name}
              </span>

              <button
                onClick={handleLogout}
                title="Logout"
                className="rounded-lg bg-[#252525] px-3 py-2 text-xs text-gray-300 transition hover:bg-red-600 hover:text-white"
              >
                Logout
              </button>

            </div>
          </header>

          {/* Conditional Left Panel Content */}
          {showNewContact ? (

            /* New Contact Screen */

            <div className="flex flex-1 flex-col p-5">

              {/* Back Button */}
              <button
                onClick={() => setShowNewContact(false)}
                className="mb-8 flex w-fit items-center gap-3 text-sm text-gray-400 transition hover:text-white"
              >
                <span className="text-xl">←</span>
                Back to chats
              </button>

              {/* New Contact Information */}
              <div className="mt-6">

                <h2 className="text-lg font-medium text-white">
                  Add a new contact
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Enter the email address of the person you want to chat with.
                </p>

              </div>

            </div>

          ) : (

            /* Chat List Screen */

            <>
              {/* Chat Search */}
              <div className="shrink-0 border-b border-[#252525] p-4">

                <div className="flex items-center gap-3 rounded-lg bg-[#1c1c1c] px-4 py-3">

                  <span className="text-gray-500">
                    ⌕
                  </span>

                  <span className="text-sm text-gray-500">
                    Search chats
                  </span>

                </div>

              </div>

              {/* Conversation List */}
              <div className="flex flex-1 items-center justify-center p-5">

                <div className="text-center">

                  <div className="mb-4 text-4xl text-gray-700">
                    ◉
                  </div>

                  <h2 className="text-base font-medium text-gray-300">
                    No conversations yet
                  </h2>

                  <p className="mt-2 text-sm text-gray-500">
                    Your chats will appear here.
                  </p>

                </div>

              </div>
            </>

          )}

        </aside>

        {/* Right Panel - Messages */}
        <section className="flex min-w-0 flex-1 flex-col bg-[#0b0b0b]">

          <div className="flex flex-1 flex-col items-center justify-center">

            <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-[#171717]">

              <span className="text-5xl text-gray-600">
                ◉
              </span>

            </div>

            <h2 className="text-2xl font-semibold text-gray-200">
              Welcome to Exchango
            </h2>

            <p className="mt-3 text-sm text-gray-500">
              Select a chat to start messaging.
            </p>

          </div>

        </section>

      </section>

    </main>
  );
}
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { searchUserByEmail } from "@/features/users/user.service";

export default function ChatPage() {
  const router = useRouter();

  // Authentication state
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const loadCurrentUser = useAuthStore(
    (state) => state.loadCurrentUser
  );
  const logout = useAuthStore((state) => state.logout);

  // Screen state
  const [showNewContact, setShowNewContact] = useState(false);

  // Contact search state
  const [searchEmail, setSearchEmail] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  // Load logged-in user
  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  // Redirect unauthenticated users
  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  // Logout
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

  // Open New Contact screen
  const handleNewContact = () => {
    setSearchEmail("");
    setSearchResult(null);
    setSearchError("");
    setShowNewContact(true);
  };

  // Return to Chat List
  const handleBackToChats = () => {
    setShowNewContact(false);
    setSearchEmail("");
    setSearchResult(null);
    setSearchError("");
  };

  // Search registered user by email
  const handleSearchUser = async (event) => {
    event.preventDefault();

    setSearchResult(null);
    setSearchError("");

    const email = searchEmail.trim();

    if (!email) {
      setSearchError("Please enter an email address");
      return;
    }

    try {
      setIsSearching(true);

      const foundUser = await searchUserByEmail(email);

      setSearchResult(foundUser);
    } catch (error) {
      setSearchError(
        error.response?.data?.message ||
        "Unable to search for this user. Please try again."
      );
    } finally {
      setIsSearching(false);
    }
  };

  // Authentication loading screen
  if (isLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0b0b0b] text-white">
        Checking your session...
      </main>
    );
  }

  return (
    <main className="flex h-screen overflow-hidden bg-[#0b0b0b] text-white">

      {/* Navigation Sidebar */}
      <aside className="flex w-[72px] shrink-0 flex-col items-center justify-between border-r border-[#252525] bg-[#111111] py-5">

        {/* Navigation Icons */}
        <div className="flex flex-col items-center gap-7">

          <button
            title="Chats"
            className="text-2xl text-white"
          >
            ☰
          </button>

          <button
            title="Calls"
            className="text-2xl text-gray-500 hover:text-white"
          >
            ☎
          </button>

          <button
            title="Status"
            className="text-2xl text-gray-500 hover:text-white"
          >
            ◉
          </button>

          <button
            title="Communities"
            className="text-2xl text-gray-500 hover:text-white"
          >
            ♧
          </button>

        </div>

        {/* Bottom Actions */}
        <div className="flex flex-col items-center gap-6">

          <button
            title="Settings"
            className="text-2xl text-gray-500 hover:text-white"
          >
            ⚙
          </button>

          <button
            onClick={() => router.push("/profile")}
            title="Profile"
            className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-[#444444] bg-[#252525] text-lg font-semibold hover:border-green-500"
          >
            {user.avatar?.url ? (
              <img
                src={user.avatar.url}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : (
              user.name?.charAt(0).toUpperCase()
            )}
          </button>

        </div>
      </aside>

      {/* Main Application Area */}
      <section className="flex min-w-0 flex-1">

        {/* Left Panel */}
        <aside className="flex w-[34%] min-w-[280px] max-w-[420px] shrink-0 flex-col border-r border-[#252525] bg-[#111111]">

          {/* Header */}
          <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#252525] px-5">

            <h1 className="text-xl font-semibold">
              {showNewContact ? "New Contact" : "Chats"}
            </h1>

            <div className="flex items-center gap-3">

              {!showNewContact && (
                <button
                  onClick={handleNewContact}
                  title="New Chat"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-2xl text-gray-400 transition hover:bg-[#252525] hover:text-white"
                >
                  ✎
                </button>
              )}

              <span className="max-w-[110px] truncate text-sm text-gray-400">
                {user.name}
              </span>

              <button
                onClick={handleLogout}
                title="Logout"
                className="rounded-lg bg-[#252525] px-3 py-2 text-xs text-gray-300 transition hover:bg-red-600 hover:text-white"
              >
                Logout
              </button>

            </div>
          </header>

          {/* Conditional Left Panel Content */}
          {showNewContact ? (

            /* New Contact Screen */

            <div className="flex flex-1 flex-col overflow-y-auto p-5">

              {/* Back Button */}
              <button
                onClick={handleBackToChats}
                className="mb-8 flex w-fit items-center gap-3 text-sm text-gray-400 transition hover:text-white"
              >
                <span className="text-xl">←</span>
                Back to chats
              </button>

              {/* New Contact Information */}
              <div>
                <h2 className="text-lg font-medium text-white">
                  Add a new contact
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Enter the email address of the person you want to chat with.
                </p>
              </div>

              {/* Email Search Form */}
              <form
                onSubmit={handleSearchUser}
                className="mt-6"
              >

                <label
                  htmlFor="contact-email"
                  className="mb-2 block text-sm text-gray-300"
                >
                  Email address
                </label>

                <input
                  id="contact-email"
                  type="email"
                  value={searchEmail}
                  onChange={(event) => {
                    setSearchEmail(event.target.value);
                    setSearchError("");
                    setSearchResult(null);
                  }}
                  placeholder="Enter email address"
                  required
                  className="w-full rounded-lg border border-[#333333] bg-[#1c1c1c] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-green-500"
                />

                <button
                  type="submit"
                  disabled={isSearching}
                  className="mt-4 w-full rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSearching ? "Searching..." : "Search"}
                </button>

              </form>

              {/* Search Error */}
              {searchError && (
                <div className="mt-4 rounded-lg border border-red-900 bg-red-950/30 p-3">
                  <p className="text-sm text-red-400">
                    {searchError}
                  </p>
                </div>
              )}

              {/* Search Result */}
              {searchResult && (
                <div className="mt-6 rounded-xl border border-[#303030] bg-[#191919] p-4">

                  <div className="flex items-center gap-3">

                    {/* User Avatar */}
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#303030] text-lg font-semibold text-white">

                      {searchResult.avatar?.url ? (
                        <img
                          src={searchResult.avatar.url}
                          alt={searchResult.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        searchResult.name?.charAt(0).toUpperCase()
                      )}

                    </div>

                    {/* User Information */}
                    <div className="min-w-0">

                      <h3 className="truncate text-sm font-semibold text-white">
                        {searchResult.name}
                      </h3>

                      <p className="truncate text-xs text-gray-400">
                        {searchResult.email}
                      </p>

                      {searchResult.username && (
                        <p className="mt-1 text-xs text-gray-500">
                          @{searchResult.username}
                        </p>
                      )}

                    </div>
                  </div>

                  {searchResult.about && (
                    <p className="mt-3 text-sm text-gray-400">
                      {searchResult.about}
                    </p>
                  )}

                </div>
              )}

            </div>

          ) : (

            /* Chat List Screen */

            <>
              {/* Chat Search */}
              <div className="shrink-0 border-b border-[#252525] p-4">

                <div className="flex items-center gap-3 rounded-lg bg-[#1c1c1c] px-4 py-3">

                  <span className="text-gray-500">
                    ⌕
                  </span>

                  <span className="text-sm text-gray-500">
                    Search chats
                  </span>

                </div>

              </div>

              {/* Conversation List */}
              <div className="flex flex-1 items-center justify-center p-5">

                <div className="text-center">

                  <div className="mb-4 text-4xl text-gray-700">
                    ◉
                  </div>

                  <h2 className="text-base font-medium text-gray-300">
                    No conversations yet
                  </h2>

                  <p className="mt-2 text-sm text-gray-500">
                    Your chats will appear here.
                  </p>

                </div>

              </div>
            </>

          )}

        </aside>

        {/* Right Panel - Messages */}
        <section className="flex min-w-0 flex-1 flex-col bg-[#0b0b0b]">

          <div className="flex flex-1 flex-col items-center justify-center">

            <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-[#171717]">

              <span className="text-5xl text-gray-600">
                ◉
              </span>

            </div>

            <h2 className="text-2xl font-semibold text-gray-200">
              Welcome to Exchango
            </h2>

            <p className="mt-3 text-sm text-gray-500">
              Select a chat to start messaging.
            </p>

          </div>

        </section>

      </section>

    </main>
  );
}
