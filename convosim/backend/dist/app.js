"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
require("express-async-errors");
const env_1 = require("./config/env");
const requestLogger_1 = require("./middleware/requestLogger");
const errorHandler_1 = require("./middleware/errorHandler");
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const scenarios_routes_1 = __importDefault(require("./routes/scenarios.routes"));
const sessions_routes_1 = __importDefault(require("./routes/sessions.routes"));
const messages_routes_1 = __importDefault(require("./routes/messages.routes"));
const reports_routes_1 = __importDefault(require("./routes/reports.routes"));
const users_routes_1 = __importDefault(require("./routes/users.routes"));
const asyncHandler_1 = require("./utils/asyncHandler");
const reports_controller_1 = require("./controllers/reports.controller");
const auth_1 = require("./middleware/auth");
const app = (0, express_1.default)();
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: env_1.env.FRONTEND_URL,
    credentials: true,
}));
app.use(express_1.default.json({ limit: '1mb' }));
app.use(requestLogger_1.requestLogger);
// Routes
app.use('/api/auth', auth_routes_1.default);
app.use('/api/scenarios', scenarios_routes_1.default);
app.use('/api/sessions', sessions_routes_1.default);
app.use('/api/sessions/:id/messages', messages_routes_1.default);
app.use('/api/sessions/:id', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(reports_controller_1.getReport));
app.use('/api', reports_routes_1.default);
app.use('/api/users', users_routes_1.default);
app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
});
// 404
app.use((_req, res) => {
    res.status(404).json({ success: false, error: 'Not found' });
});
app.use(errorHandler_1.errorHandler);
exports.default = app;
//# sourceMappingURL=app.js.map