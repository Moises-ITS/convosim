"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encodeCursor = encodeCursor;
exports.decodeCursor = decodeCursor;
exports.buildPage = buildPage;
function encodeCursor(timestamp) {
    return Buffer.from(timestamp.toISOString()).toString('base64url');
}
function decodeCursor(cursor) {
    const iso = Buffer.from(cursor, 'base64url').toString('utf-8');
    const date = new Date(iso);
    if (isNaN(date.getTime())) {
        throw new Error('Invalid cursor');
    }
    return date;
}
function buildPage(rows, limit, timestampField = 'started_at') {
    const hasMore = rows.length > limit;
    const data = hasMore ? rows.slice(0, limit) : rows;
    const lastRow = data[data.length - 1];
    const nextCursor = hasMore && lastRow
        ? encodeCursor(lastRow[timestampField])
        : null;
    return { data, nextCursor, hasMore };
}
//# sourceMappingURL=pagination.js.map