import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useEmailToken } from "../hooks/useEmailToken";
import PasswordStrength from "../components/auth/PasswordStrength";
import { passwordError } from "../services/passwordRules";
import axios from "axios";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole } from "lucide-react";

import AuthLayout from "../components/auth/AuthLayout";
import { resetPassword } from "../services/auth.service";

function ResetPassword() {
  const navigate = useNavigate();
  const token = useEmailToken();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!success) return undefined;
    const timeout = window.setTimeout(() => {
      navigate("/login", { replace: true });
    }, 2000);
    return () => window.clearTimeout(timeout);
  }, [navigate, success]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!token) {
      setError("Invalid or missing password reset token. Please request a new reset link.");
      return;
    }
    const issue = passwordError(password);
    if (issue) {
      setError(issue);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      const response = await resetPassword(token, password);

      if (!response.success) {
        setError(response.message || "Unable to reset your password.");
        return;
      }

      setSuccess(response.message || "Your password has been reset successfully.");
      setPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.errors?.[0]?.message || err.response?.data?.message ||
          "Reset link may be invalid or expired. Please request a new one.",
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const renderPasswordInput = (
    id: "password" | "confirmPassword",
    label: string,
    value: string,
    setValue: (value: string) => void,
    visible: boolean,
    setVisible: (visible: boolean) => void,
  ) => (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-input-wrap">
        <LockKeyhole size={18} aria-hidden="true" />
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={id === "password" ? "Create a new password" : "Enter it again to confirm"}
          autoComplete="new-password"
          minLength={id === "password" ? 8 : undefined}
          maxLength={72}
          required
          disabled={loading || !!success}
        />
        <button
          className="auth-visibility"
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          disabled={loading || !!success}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {id === "password" && <PasswordStrength password={password}/>}
    </div>
  );

  return (
    <AuthLayout
      eyebrow="ACCOUNT SECURITY"
      title="Choose a new password"
      description="Create a strong password to protect your account and continue learning."
    >
      {(!token || error) && <div className="auth-alert" role="alert">
        {error || "The reset link is missing."} <Link to="/forgot-password" className="auth-text-link">Request a new link</Link>
      </div>}
      {success && (
        <div className="auth-success" role="status">
          <span className="flex items-center gap-2 font-semibold"><CheckCircle2 size={17} /> Password updated</span>
          <span className="mt-1 block">{success}</span>
          <span className="mt-1 block text-xs">Taking you back to sign in…</span>
        </div>
      )}
      {token && !success && <form onSubmit={handleSubmit} className="auth-form">
        {renderPasswordInput("password", "New password", password, setPassword, showPassword, setShowPassword)}
        {renderPasswordInput("confirmPassword", "Confirm new password", confirmPassword, setConfirmPassword, showConfirmPassword, setShowConfirmPassword)}
        <button className="auth-submit" type="submit" disabled={loading || !!success}>
          {loading ? <><span className="auth-spinner" aria-hidden="true" /> Updating password…</> : <>Reset password <ArrowRight size={18} aria-hidden="true" /></>}
        </button>
      </form>}
      <p className="auth-switch">
        <Link to="/login" className="auth-text-link"><ArrowLeft size={15} /> Back to sign in</Link>
      </p>
    </AuthLayout>
  );
}

export default ResetPassword;
