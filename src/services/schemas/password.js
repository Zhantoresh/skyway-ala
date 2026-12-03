// Signup rules: valid e-mail, 8+ characters with at least one number and one special character.
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function passwordChecks(password = "") {
  return {
    length: password.length >= 8,
    number: /\d/.test(password),
    special: /[^A-Za-z0-9\s]/.test(password),
  };
}

export function validateSignup({ displayName = "", email = "", password = "", confirm = "" }) {
  const errors = {};
  if (displayName.trim().length < 2) errors.displayName = "validation.name";
  if (!EMAIL_PATTERN.test(email.trim())) errors.email = "validation.email";
  const checks = passwordChecks(password);
  if (!checks.length || !checks.number || !checks.special) errors.password = "validation.password";
  if (!confirm) errors.confirm = "validation.required";
  else if (confirm !== password) errors.confirm = "validation.confirm";
  return errors;
}
