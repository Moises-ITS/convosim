import crypto from 'crypto';

// Mock dependencies before imports
jest.mock('../../src/config/db', () => ({
  db: { query: jest.fn() },
}));

jest.mock('../../src/config/env', () => ({
  env: {
    JWT_SECRET: 'test-secret-at-least-32-characters-long!!',
    JWT_REFRESH_SECRET: 'refresh-secret-at-least-32-characters-long!',
    JWT_ACCESS_EXPIRES_IN: '15m',
    JWT_REFRESH_EXPIRES_IN: '7d',
    NODE_ENV: 'test',
  },
}));

import { db } from '../../src/config/db';
import * as authService from '../../src/services/auth.service';
import { ConflictError, UnauthorizedError } from '../../src/middleware/errorHandler';

const mockQuery = db.query as jest.Mock;

describe('authService.register', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws ConflictError when email already exists', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{ id: 'existing' }] });
    await expect(authService.register('a@b.com', 'Alice', 'pass1234')).rejects.toThrow(ConflictError);
  });

  it('returns user and tokens on success', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [] }) // email check
      .mockResolvedValueOnce({ rows: [{ id: 'u1', email: 'a@b.com', name: 'Alice', role: 'user', created_at: new Date(), updated_at: new Date() }] }) // insert user
      .mockResolvedValueOnce({ rows: [] }); // insert refresh token

    const result = await authService.register('a@b.com', 'Alice', 'password123');
    expect(result.user.email).toBe('a@b.com');
    expect(result.tokens.accessToken).toBeTruthy();
    expect(result.tokens.refreshToken).toBeTruthy();
  });

  it('lowercases and trims email', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: 'u1', email: 'alice@example.com', name: 'Alice', role: 'user', created_at: new Date(), updated_at: new Date() }] })
      .mockResolvedValueOnce({ rows: [] });

    await authService.register('  Alice@Example.COM  ', 'Alice', 'password123');
    const insertCall = mockQuery.mock.calls[1];
    expect(insertCall[1][0]).toBe('alice@example.com');
  });
});

describe('authService.login', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws UnauthorizedError for unknown email', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    await expect(authService.login('unknown@b.com', 'pass')).rejects.toThrow(UnauthorizedError);
  });

  it('throws UnauthorizedError for wrong password', async () => {
    // bcrypt hash of "correctpassword"
    const bcrypt = await import('bcryptjs');
    const hash = await bcrypt.hash('correctpassword', 12);
    mockQuery.mockResolvedValueOnce({ rows: [{ id: 'u1', email: 'a@b.com', name: 'Alice', role: 'user', hashed_password: hash, created_at: new Date(), updated_at: new Date() }] });
    await expect(authService.login('a@b.com', 'wrongpassword')).rejects.toThrow(UnauthorizedError);
  });
});

describe('authService.refresh', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws UnauthorizedError for unknown token', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    await expect(authService.refresh('bad-token')).rejects.toThrow(UnauthorizedError);
  });

  it('throws UnauthorizedError for expired token', async () => {
    const expiredDate = new Date(Date.now() - 1000).toISOString();
    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 'rt1', uid: 'u1', email: 'a@b.com', role: 'user', expires_at: expiredDate }],
    });
    await expect(authService.refresh('any-token')).rejects.toThrow(UnauthorizedError);
  });
});

describe('authService.logout', () => {
  it('deletes the token hash for the user', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    await authService.logout('user-id', 'raw-token');
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('DELETE FROM refresh_tokens'),
      expect.arrayContaining(['user-id'])
    );
  });
});
