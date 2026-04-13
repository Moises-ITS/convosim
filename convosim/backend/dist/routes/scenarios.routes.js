"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const db_1 = require("../config/db");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/', (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const result = await db_1.db.query('SELECT * FROM scenarios ORDER BY title ASC');
    res.json({ success: true, data: result.rows });
}));
router.get('/:id', (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const result = await db_1.db.query('SELECT * FROM scenarios WHERE id = $1', [req.params.id]);
    if (!result.rows[0])
        throw new errorHandler_1.NotFoundError('Scenario');
    res.json({ success: true, data: result.rows[0] });
}));
router.get('/:id/personas', (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const result = await db_1.db.query('SELECT * FROM personas WHERE scenario_id = $1', [req.params.id]);
    res.json({ success: true, data: result.rows });
}));
exports.default = router;
//# sourceMappingURL=scenarios.routes.js.map