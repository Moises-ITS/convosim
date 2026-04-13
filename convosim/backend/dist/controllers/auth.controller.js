"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.login = login;
exports.refresh = refresh;
exports.logout = logout;
const zod_1 = require("zod");
const authService = __importStar(require("../services/auth.service"));
const registerSchema = zod_1.z.object({
    email: zod_1.z.string().trim().email(),
    name: zod_1.z.string().trim().min(1).max(100),
    password: zod_1.z.string().min(8).max(128),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().trim().email(),
    password: zod_1.z.string().min(1),
});
const refreshSchema = zod_1.z.object({
    refreshToken: zod_1.z.string().min(1),
});
const logoutSchema = zod_1.z.object({
    refreshToken: zod_1.z.string().min(1),
});
async function register(req, res) {
    const { email, name, password } = registerSchema.parse(req.body);
    const { user, tokens } = await authService.register(email, name, password);
    res.status(201).json({ success: true, data: { user, ...tokens } });
}
async function login(req, res) {
    const { email, password } = loginSchema.parse(req.body);
    const { user, tokens } = await authService.login(email, password);
    res.json({ success: true, data: { user, ...tokens } });
}
async function refresh(req, res) {
    const { refreshToken } = refreshSchema.parse(req.body);
    const tokens = await authService.refresh(refreshToken);
    res.json({ success: true, data: tokens });
}
async function logout(req, res) {
    const { refreshToken } = logoutSchema.parse(req.body);
    await authService.logout(req.user.userId, refreshToken);
    res.status(204).send();
}
//# sourceMappingURL=auth.controller.js.map