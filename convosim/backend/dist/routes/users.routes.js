"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const db_1 = require("../config/db");
const errorHandler_1 = require("../middleware/errorHandler");
const zod_1 = require("zod");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/me', (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const result = await db_1.db.query(`SELECT u.id, u.email, u.name, u.role, u.created_at, u.updated_at,
            COUNT(DISTINCT s.id) AS total_sessions,
            COUNT(DISTINCT r.id) AS total_reports
     FROM users u
     LEFT JOIN sessions s ON s.user_id = u.id
     LEFT JOIN reports r ON r.session_id = s.id
     WHERE u.id = $1
     GROUP BY u.id`, [req.user.userId]);
    res.json({ success: true, data: result.rows[0] });
}));
const updateSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1).optional(),
    email: zod_1.z.string().trim().email().optional(),
}).refine(data => Object.keys(data).length > 0, { message: 'No fields to update' });
router.post('/me', (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { name, email } = updateSchema.parse(req.body);
    const setClauses = [];
    const values = [];
    let idx = 1;
    if (name !== undefined) {
        setClauses.push(`name = $${idx++}`);
        values.push(name);
    }
    if (email !== undefined) {
        setClauses.push(`email = $${idx++}`);
        values.push(email.toLowerCase());
    }
    if (setClauses.length === 0)
        throw new errorHandler_1.ValidationError('No fields to update');
    values.push(req.user.userId);
    const result = await db_1.db.query(`UPDATE users SET ${setClauses.join(', ')} WHERE id = $${idx} RETURNING id, email, name, role, created_at, updated_at`, values);
    res.json({ success: true, data: result.rows[0] });
}));
exports.default = router;
//# sourceMappingURL=users.routes.js.map