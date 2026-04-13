import { describe, expect, it } from 'vitest';
import { validateLogin, validateRegister } from './auth';

describe('auth validation', () => {
  it('validates login input', () => {
    expect(validateLogin({ email: 'user@example.com', password: 'password123' })).toBeNull();
    expect(validateLogin({ email: 'bad-email', password: 'password123' })).toBe(
      'Please enter a valid email address.'
    );
    expect(validateLogin({ email: 'user@example.com', password: 'short' })).toBe(
      'Password must be at least 8 characters.'
    );
  });

  it('validates register input', () => {
    expect(validateRegister({ name: 'Moise', email: 'moise@example.com', password: 'password123' })).toBeNull();
    expect(validateRegister({ name: 'M', email: 'moise@example.com', password: 'password123' })).toBe(
      'Name must be at least 2 characters.'
    );
  });
});
