"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getReport = getReport;
exports.getUserReports = getUserReports;
exports.createReportRouter = createReportRouter;
const db_1 = require("../config/db");
const errorHandler_1 = require("../middleware/errorHandler");
const asyncHandler_1 = require("../utils/asyncHandler");
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
async function getReport(req, res) {
    const sessionId = req.params.id;
    const sessionResult = await db_1.db.query('SELECT user_id, status FROM sessions WHERE id = $1', [sessionId]);
    if (!sessionResult.rows[0])
        throw new errorHandler_1.NotFoundError('Session');
    if (sessionResult.rows[0].user_id !== req.user.userId)
        throw new errorHandler_1.ForbiddenError();
    const reportResult = await db_1.db.query('SELECT * FROM reports WHERE session_id = $1', [sessionId]);
    if (!reportResult.rows[0]) {
        res.status(202).json({ success: true, status: 'processing' });
        return;
    }
    res.json({ success: true, data: reportResult.rows[0] });
}
async function getUserReports(req, res) {
    const result = await db_1.db.query(`SELECT r.*, s.scenario_id, sc.title AS scenario_title, s.started_at
     FROM reports r
     JOIN sessions s ON s.id = r.session_id
     JOIN scenarios sc ON sc.id = s.scenario_id
     WHERE s.user_id = $1
     ORDER BY r.generated_at DESC
     LIMIT 50`, [req.user.userId]);
    res.json({ success: true, data: result.rows });
}
// Report route wired into sessions router
function createReportRouter() {
    const router = (0, express_1.Router)({ mergeParams: true });
    router.use(auth_1.authenticate);
    router.get('/:id/report', (0, asyncHandler_1.asyncHandler)(getReport));
    return router;
}
//# sourceMappingURL=reports.controller.js.map