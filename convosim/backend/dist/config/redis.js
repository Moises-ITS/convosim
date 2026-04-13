"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redis = void 0;
exports.sessionKey = sessionKey;
exports.rateLimitKey = rateLimitKey;
const ioredis_1 = __importDefault(require("ioredis"));
const env_1 = require("./env");
exports.redis = new ioredis_1.default(env_1.env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: null,
});
function sessionKey(sessionId) {
    return `session:${sessionId}`;
}
function rateLimitKey(route, identifier) {
    return `ratelimit:${route}:${identifier}`;
}
//# sourceMappingURL=redis.js.map