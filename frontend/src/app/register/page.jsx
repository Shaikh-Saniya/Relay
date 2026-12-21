import AuthForm from "@/components/auth/auth-form";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-sd-bg px-4">
      <section className="w-full max-w-md rounded-xl bg-sd-card p-8 border border-[#30274a]">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold font-display text-sd-text">
            Exchango
          </h1>
          <h2 className="mt-5 text-2xl font-semibold text-sd-text">
            Create your account
          </h2>
          <p className="mt-2 text-sm text-sd-muted">
            Register to start connecting with people.
          </p>
        </div>
        <AuthForm mode="register" />
      </section>
    </main>
  );
}
