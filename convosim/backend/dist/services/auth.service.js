"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.login = login;
exports.refresh = refresh;
exports.logout = logout;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const crypto_1 = __importDefault(require("crypto"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const uuid_1 = require("uuid");
const db_1 = require("../config/db");
const env_1 = require("../config/env");
const errorHandler_1 = require("../middleware/errorHandler");
const SALT_ROUNDS = 12;
// Used to prevent timing attacks when user not found
const STATIC_INVALID_HASH = '$2b$12$invalidhashfortimingneutralityXXXXXXXXXXXXXXXXXXXXXXX';
function hashToken(raw) {
    return crypto_1.default.createHash('sha256').update(raw).digest('hex');
}
function signAccessToken(user) {
    const payload = { userId: user.id, email: user.email, role: user.role };
    return jsonwebtoken_1.default.sign(payload, env_1.env.JWT_SECRET, {
        expiresIn: env_1.env.JWT_ACCESS_EXPIRES_IN,
    });
}
async function issueRefreshToken(userId) {
    const raw = (0, uuid_1.v4)();
    const hash = hashToken(raw);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await db_1.db.query(`INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at)
     VALUES (uuid_generate_v4(), $1, $2, $3)`, [userId, hash, expiresAt]);
    return raw;
}
async function register(email, name, password) {
    const normalizedEmail = email.toLowerCase().trim();
    const normalizedName = name.trim();
    const existing = await db_1.db.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows[0])
        throw new errorHandler_1.ConflictError('Email already registered');
    const hashed_password = await bcryptjs_1.default.hash(password, SALT_ROUNDS);
    const result = await db_1.db.query(`INSERT INTO users (id, email, name, hashed_password, role, created_at, updated_at)
     VALUES (uuid_generate_v4(), $1, $2, $3, 'user', NOW(), NOW())
     RETURNING id, email, name, role, created_at, updated_at`, [normalizedEmail, normalizedName, hashed_password]);
    const user = result.rows[0];
    const [accessToken, refreshToken] = await Promise.all([
        Promise.resolve(signAccessToken(user)),
        issueRefreshToken(user.id),
    ]);
    return { user, tokens: { accessToken, refreshToken } };
}
async function login(email, password) {
    const normalizedEmail = email.toLowerCase().trim();
    const result = await db_1.db.query('SELECT * FROM users WHERE email = $1', [normalizedEmail]);
    const user = result.rows[0];
    // Always compare to prevent timing attacks
    const hashToCompare = user?.hashed_password ?? STATIC_INVALID_HASH;
    const match = await bcryptjs_1.default.compare(password, hashToCompare);
    if (!user || !match)
        throw new errorHandler_1.UnauthorizedError('Invalid email or password');
    // Clean up expired tokens
    await db_1.db.query('DELETE FROM refresh_tokens WHERE user_id = $1 AND expires_at < NOW()', [user.id]);
    const [accessToken, refreshToken] = await Promise.all([
        Promise.resolve(signAccessToken(user)),
        issueRefreshToken(user.id),
    ]);
    const { hashed_password: _, ...safeUser } = user;
    return { user: safeUser, tokens: { accessToken, refreshToken } };
}
async function refresh(rawToken) {
    const hash = hashToken(rawToken);
    const result = await db_1.db.query(`SELECT rt.*, u.id as uid, u.email, u.role
     FROM refresh_tokens rt
     JOIN users u ON u.id = rt.user_id
     WHERE rt.token_hash = $1`, [hash]);
    const row = result.rows[0];
    if (!row)
        throw new errorHandler_1.UnauthorizedError('Invalid refresh token');
    if (new Date(row.expires_at) < new Date())
        throw new errorHandler_1.UnauthorizedError('Refresh token expired');
    // Rotate: delete old, issue new
    await db_1.db.query('DELETE FROM refresh_tokens WHERE id = $1', [row.id]);
    const user = { id: row.uid, email: row.email, role: row.role };
    const [accessToken, refreshToken] = await Promise.all([
        Promise.resolve(signAccessToken(user)),
        issueRefreshToken(user.id),
    ]);
    return { accessToken, refreshToken };
}
async function logout(userId, rawToken) {
    const hash = hashToken(rawToken);
    await db_1.db.query('DELETE FROM refresh_tokens WHERE user_id = $1 AND token_hash = $2', [userId, hash]);
}
//# sourceMappingURL=auth.service.js.map