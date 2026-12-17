
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { verifyEmail } from "../services/auth.service";

function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    const verify = async () => {
      if (!token) {
        setMessage("Verification token is missing.");
        setLoading(false);
        return;
      }

      try {
        const response = await verifyEmail(token);

        if (active) {
          setSuccess(true);
          setMessage(response.message);
        }
      } catch (error: unknown) {
        if (!active) return;

        const apiError = error as {
          response?: {
            data?: { message?: string };
          };
        };

        setMessage(
          apiError.response?.data?.message ||
          "Email verification failed. Please request a new verification link."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    verify();

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl sm:p-10">

        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-2xl">
          {loading ? "⏳" : success ? "✅" : "❌"}
        </div>

        <h1 className="text-3xl font-bold text-slate-900">
          {loading
            ? "Verifying Email..."
            : success
              ? "Email Verified!"
              : "Verification Failed"}
        </h1>

        <p
          role={loading ? "status" : "alert"}
          className={`mt-4 rounded-lg p-4 text-sm ${
            loading
              ? "bg-indigo-50 text-indigo-700"
              : success
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-red-700"
          }`}
        >
          {loading
            ? "Please wait while we verify your email address."
            : message}
        </p>

        {!loading && (
          <Link
            to="/login"
            className="mt-7 inline-block w-full rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white transition hover:bg-indigo-700"
          >
            Continue to Login
          </Link>
        )}

        {!loading && !success && (
          <Link
            to="/register"
            className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Back to Registration
          </Link>
        )}
      </section>
    </main>
  );
}

export default VerifyEmail;
