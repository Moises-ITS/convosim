"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
exports.checkDbConnection = checkDbConnection;
const pg_1 = require("pg");
const env_1 = require("./env");
exports.db = new pg_1.Pool({
    connectionString: env_1.env.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});
async function checkDbConnection() {
    const client = await exports.db.connect();
    try {
        await client.query('SELECT 1');
    }
    finally {
        client.release();
    }
}
//# sourceMappingURL=db.js.map