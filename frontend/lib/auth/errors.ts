// Better Auth error to a message

export type AuthClientError = {
  code?: string;
  status?: number;
  message?: string;
} | null;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_RULE = `Use de ${PASSWORD_MIN_LENGTH} a ${PASSWORD_MAX_LENGTH} caracteres.`;

const TOO_MANY_ATTEMPTS = "Muitas tentativas. Aguarde um instante e tente novamente.";
const GENERIC = "Algo deu errado. Tente novamente.";

export function isRateLimited(error: AuthClientError) {
  return error?.status === 429;
}

export function signInErrorMessage(error: AuthClientError): string {
  if (!error) return GENERIC;
  if (isRateLimited(error)) return TOO_MANY_ATTEMPTS;

  if (error.code === "ACCOUNT_DEACTIVATED" || error.code === "BANNED_USER") {
    return "Esta conta foi desativada. Fale com o administrador.";
  }

  // Don't say which one was wrong
  if (error.status === 401 || error.code === "INVALID_EMAIL_OR_PASSWORD") {
    return "E-mail ou senha inválidos.";
  }

  return GENERIC;
}

export type SignInFieldErrors = { email?: string; password?: string };

/** Check before sending, empty when ok */
export function validateSignIn(values: {
  email: string;
  password: string;
}): SignInFieldErrors {
  const errors: SignInFieldErrors = {};
  const email = values.email.trim();

  if (!email) {
    errors.email = "Informe seu e-mail.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Informe um endereço de e-mail válido.";
  }

  // No length rules on sign in
  if (!values.password) {
    errors.password = "Informe sua senha.";
  }

  return errors;
}

export function isInvalidResetToken(error: AuthClientError) {
  return error?.code === "INVALID_TOKEN" || error?.code === "USER_NOT_FOUND";
}

export function resetPasswordErrorMessage(error: AuthClientError): string {
  if (!error) return GENERIC;
  if (isRateLimited(error)) return TOO_MANY_ATTEMPTS;

  if (
    error.code === "PASSWORD_TOO_SHORT" ||
    error.code === "PASSWORD_TOO_LONG"
  ) {
    return PASSWORD_RULE;
  }

  return GENERIC;
}

export function changePasswordErrorMessage(error: AuthClientError): string {
  if (!error) return GENERIC;
  if (isRateLimited(error)) return TOO_MANY_ATTEMPTS;

  if (error.code === "INVALID_PASSWORD") {
    return "Sua senha atual está incorreta.";
  }
  if (
    error.code === "PASSWORD_TOO_SHORT" ||
    error.code === "PASSWORD_TOO_LONG"
  ) {
    return PASSWORD_RULE;
  }

  return GENERIC;
}

/** Check the password rules, null when ok */
export function validateNewPassword(
  password: string,
  confirmation: string,
): string | null {
  if (
    password.length < PASSWORD_MIN_LENGTH ||
    password.length > PASSWORD_MAX_LENGTH
  ) {
    return PASSWORD_RULE;
  }
  if (password !== confirmation) return "As senhas não coincidem.";
  return null;
}
