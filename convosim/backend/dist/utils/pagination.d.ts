import { PaginatedResult } from '../types';
export declare function encodeCursor(timestamp: Date): string;
export declare function decodeCursor(cursor: string): Date;
export declare function buildPage<T extends {
    started_at?: Date;
    generated_at?: Date;
}>(rows: T[], limit: number, timestampField?: keyof T): PaginatedResult<T>;
//# sourceMappingURL=pagination.d.ts.map