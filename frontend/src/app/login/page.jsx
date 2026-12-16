
import AuthForm from "@/components/auth/auth-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4">

      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">

        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-green-700">
            Exchango
          </h1>

          <h2 className="mt-5 text-2xl font-semibold text-gray-900">
            Welcome Back
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Login to continue your conversations.
          </p>
        </div>

        <AuthForm mode="login" />

      </section>

    </main>
  );
}
