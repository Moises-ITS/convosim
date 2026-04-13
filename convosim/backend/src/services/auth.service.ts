import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/db';
import { env } from '../config/env';
import { User, AuthTokens, JwtPayload } from '../types';
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../middleware/errorHandler';

const SALT_ROUNDS = 12;
// Used to prevent timing attacks when user not found
const STATIC_INVALID_HASH =
  '$2b$12$invalidhashfortimingneutralityXXXXXXXXXXXXXXXXXXXXXXX';

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function signAccessToken(user: Pick<User, 'id' | 'email' | 'role'>): string {
  const payload: JwtPayload = { userId: user.id, email: user.email, role: user.role };
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  } as jwt.SignOptions);
}

async function issueRefreshToken(userId: string): Promise<string> {
  const raw = uuidv4();
  const hash = hashToken(raw);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await db.query(
    `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at)
     VALUES (uuid_generate_v4(), $1, $2, $3)`,
    [userId, hash, expiresAt]
  );
  return raw;
}

export async function register(
  email: string,
  name: string,
  password: string
): Promise<{ user: Omit<User, 'hashed_password'>; tokens: AuthTokens }> {
  const normalizedEmail = email.toLowerCase().trim();
  const normalizedName = name.trim();

  const existing = await db.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
  if (existing.rows[0]) throw new ConflictError('Email already registered');

  const hashed_password = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await db.query<User>(
    `INSERT INTO users (id, email, name, hashed_password, role, created_at, updated_at)
     VALUES (uuid_generate_v4(), $1, $2, $3, 'user', NOW(), NOW())
     RETURNING id, email, name, role, created_at, updated_at`,
    [normalizedEmail, normalizedName, hashed_password]
  );
  const user = result.rows[0];

  const [accessToken, refreshToken] = await Promise.all([
    Promise.resolve(signAccessToken(user)),
    issueRefreshToken(user.id),
  ]);

  return { user, tokens: { accessToken, refreshToken } };
}

export async function login(
  email: string,
  password: string
): Promise<{ user: Omit<User, 'hashed_password'>; tokens: AuthTokens }> {
  const normalizedEmail = email.toLowerCase().trim();

  const result = await db.query<User>(
    'SELECT * FROM users WHERE email = $1',
    [normalizedEmail]
  );
  const user = result.rows[0];

  // Always compare to prevent timing attacks
  const hashToCompare = user?.hashed_password ?? STATIC_INVALID_HASH;
  const match = await bcrypt.compare(password, hashToCompare);

  if (!user || !match) throw new UnauthorizedError('Invalid email or password');

  // Clean up expired tokens
  await db.query(
    'DELETE FROM refresh_tokens WHERE user_id = $1 AND expires_at < NOW()',
    [user.id]
  );

  const [accessToken, refreshToken] = await Promise.all([
    Promise.resolve(signAccessToken(user)),
    issueRefreshToken(user.id),
  ]);

  const { hashed_password: _, ...safeUser } = user;
  return { user: safeUser, tokens: { accessToken, refreshToken } };
}

export async function refresh(
  rawToken: string
): Promise<AuthTokens> {
  const hash = hashToken(rawToken);
  const result = await db.query(
    `SELECT rt.*, u.id as uid, u.email, u.role
     FROM refresh_tokens rt
     JOIN users u ON u.id = rt.user_id
     WHERE rt.token_hash = $1`,
    [hash]
  );
  const row = result.rows[0];
  if (!row) throw new UnauthorizedError('Invalid refresh token');
  if (new Date(row.expires_at) < new Date()) throw new UnauthorizedError('Refresh token expired');

  // Rotate: delete old, issue new
  await db.query('DELETE FROM refresh_tokens WHERE id = $1', [row.id]);

  const user = { id: row.uid, email: row.email, role: row.role } as User;
  const [accessToken, refreshToken] = await Promise.all([
    Promise.resolve(signAccessToken(user)),
    issueRefreshToken(user.id),
  ]);
  return { accessToken, refreshToken };
}

export async function logout(userId: string, rawToken: string): Promise<void> {
  const hash = hashToken(rawToken);
  await db.query(
    'DELETE FROM refresh_tokens WHERE user_id = $1 AND token_hash = $2',
    [userId, hash]
  );
}
