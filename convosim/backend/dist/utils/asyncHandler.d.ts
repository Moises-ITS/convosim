import { Request, Response, NextFunction, RequestHandler } from 'express';
type AsyncRequestHandler<TReq extends Request = Request> = (req: TReq, res: Response, next: NextFunction) => Promise<unknown>;
export declare function asyncHandler<TReq extends Request>(fn: AsyncRequestHandler<TReq>): RequestHandler;
export {};
//# sourceMappingURL=asyncHandler.d.ts.map