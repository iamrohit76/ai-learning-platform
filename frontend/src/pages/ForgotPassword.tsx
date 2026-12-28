import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail } from "lucide-react";

import AuthLayout from "../components/auth/AuthLayout";
import { forgotPassword } from "../services/auth.service";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading || success) return;
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);
      const response = await forgotPassword(email.trim());

      if (!response.success) {
        setError(response.message || "Unable to process your request.");
        return;
      }

      setSuccess(
        response.message ||
        "If an account exists with this email, password reset instructions will be sent.",
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
          "Unable to send reset instructions. Please try again.",
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="ACCOUNT RECOVERY"
      title="Forgot your password?"
      description="Enter your account email and we’ll send you a secure link to get back to learning."
    >
      {error && <div className="auth-alert" role="alert">{error}</div>}
      {success && (
        <div className="auth-success" role="status">
          <span className="flex items-center gap-2 font-semibold"><CheckCircle2 size={17} /> Request received</span>
          <span className="mt-1 block">{success}</span>
        </div>
      )}
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="auth-field">
          <label htmlFor="email">Email address</label>
          <div className="auth-input-wrap">
            <Mail size={18} aria-hidden="true" />
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => { setEmail(event.target.value); setSuccess(""); }}
              placeholder="you@example.com"
              autoComplete="email"
              autoCapitalize="none"
              required
              disabled={loading}
            />
          </div>
        </div>
        <button className="auth-submit" type="submit" disabled={loading || !!success}>
          {loading ? <><span className="auth-spinner" aria-hidden="true" /> Sending link…</> : <>Send reset link <ArrowRight size={18} aria-hidden="true" /></>}
        </button>
      </form>
      <p className="auth-switch">
        <Link to="/login" className="auth-text-link"><ArrowLeft size={15} /> Back to sign in</Link>
      </p>
    </AuthLayout>
  );
}

export default ForgotPassword;
