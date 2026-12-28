import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useEmailToken } from "../hooks/useEmailToken";
import axios from "axios";
import {
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  MailCheck,
  XCircle,
} from "lucide-react";

import AuthLayout from "../components/auth/AuthLayout";
import { verifyEmail } from "../services/auth.service";

type VerificationStatus = "loading" | "success" | "error";

function VerifyEmail() {
  const { state } = useLocation();
  const token = useEmailToken();
  const [instructor, setInstructor] = useState(state?.role === "instructor");
  const login = instructor ? "/login?portal=instructor" : "/login";
  const [status, setStatus] = useState<VerificationStatus>("loading");
  const [message, setMessage] = useState("Verifying your email address...");

  useEffect(() => {
    let isMounted = true;

    const handleVerification = async () => {
      if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
        setStatus("error");
        setMessage("This link is missing or invalid. Please use the verification link sent to your email.");
        return;
      }

      try {
        const response = await verifyEmail(token);

        if (!isMounted) return;

        if (response.success) {
          setInstructor(response.data?.user.role === "instructor");
          setStatus("success");
          setMessage(response.message || "Your email address has been verified successfully.");
        } else {
          setStatus("error");
          setMessage(response.message || "Email verification failed. Please try again.");
        }
      } catch (err: unknown) {
        if (!isMounted) return;

        if (axios.isAxiosError(err)) {
          setMessage(err.response?.data?.message || "The verification link may be invalid or expired.");
        } else {
          setMessage("Something went wrong during email verification.");
        }
        setStatus("error");
      }
    };

    // StrictMode replays mount effects. Only consume the link on the active mount.
    queueMicrotask(() => { if (isMounted && !(state?.registered && !token)) void handleVerification(); });
    return () => {
      isMounted = false;
    };
  }, [token, state]);

  if (!token && state?.registered) {
    return <AuthLayout eyebrow="ACCOUNT VERIFICATION" title={state.sent ? "Check your inbox" : "Account created"}
      description={state.sent ? "Open the verification link in your LearnSphere email within 24 hours." : "We could not send your verification email."}>
      <div role="status" className="auth-status-note">
        <MailCheck size={20} className="shrink-0"/>
        {state.sent ? "Check your spam folder too. After verification, sign in to continue." : "Sign in with your new password to retry delivery."}
      </div>
      <Link to={login} className="auth-submit">Continue to sign in <ArrowRight size={18}/></Link>
    </AuthLayout>;
  }

  const statusTitle = status === "loading"
    ? "Verifying your email"
    : status === "success"
      ? "Email verified!"
      : "Verification failed";
  const statusIcon = status === "loading"
    ? <LoaderCircle className="animate-spin" size={30} aria-hidden="true" />
    : status === "success"
      ? <CheckCircle2 size={30} aria-hidden="true" />
      : <XCircle size={30} aria-hidden="true" />;

  return (
    <AuthLayout
      eyebrow="ACCOUNT VERIFICATION"
      title={statusTitle}
      description={message}
    >
      <div className={`auth-status-icon${status === "success" ? " is-success" : status === "error" ? " is-error" : ""}`} aria-hidden="true">
        {statusIcon}
      </div>

      {status === "loading" && (
        <div className="auth-status-note" role="status">
          <MailCheck size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          Please wait while we activate your account.
        </div>
      )}
      {status === "success" && (
        <div className="auth-status-note is-success" role="status">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          Your account is ready. Sign in to start your learning journey.
        </div>
      )}
      {status === "error" && (
        <div className="auth-status-note is-error" role="alert">
          <XCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          Open your latest email. If the link expired, sign in with your password to request a new one.
        </div>
      )}

      {status !== "loading" && (
        <Link to={login} className="auth-submit">
          {status === "success" ? "Continue to sign in" : "Back to sign in"}
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      )}
    </AuthLayout>
  );
}

export default VerifyEmail;
