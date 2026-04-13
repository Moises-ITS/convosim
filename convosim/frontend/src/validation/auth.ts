export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  name: string;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function validateLogin(input: LoginInput): string | null {
  if (!isValidEmail(input.email.trim())) return 'Please enter a valid email address.';
  if (input.password.trim().length < 8) return 'Password must be at least 8 characters.';
  return null;
}

export function validateRegister(input: RegisterInput): string | null {
  if (input.name.trim().length < 2) return 'Name must be at least 2 characters.';
  return validateLogin(input);
}
