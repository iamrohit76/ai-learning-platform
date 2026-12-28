export const passwordRules = [
  { label: "8–72 characters", test: (value: string) => value.length >= 8 && value.length <= 72 },
  { label: "One uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
  { label: "One lowercase letter", test: (value: string) => /[a-z]/.test(value) },
  { label: "One number", test: (value: string) => /[0-9]/.test(value) },
];

export function passwordError(password: string) {
  const missing = passwordRules.filter(rule => !rule.test(password));
  return missing.length ? "Password requires " + missing.map(rule => rule.label.toLowerCase()).join(", ") + "." : "";
}
