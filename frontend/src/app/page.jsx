
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-100">

      <h1 className="text-5xl font-bold text-green-700">
        Exchango
      </h1>

      <p className="mt-4 text-gray-600">
        Every conversation brings us closer.
      </p>

      <div className="mt-8 flex gap-4">

        <Link
          href="/login"
          className="rounded-lg bg-green-700 px-6 py-3 text-white"
        >
          Login
        </Link>

        <Link
          href="/register"
          className="rounded-lg border border-green-700 px-6 py-3 text-green-700"
        >
          Register
        </Link>

      </div>

    </main>
  );
}
