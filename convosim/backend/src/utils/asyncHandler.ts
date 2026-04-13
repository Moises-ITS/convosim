import { Request, Response, NextFunction, RequestHandler } from 'express';

type AsyncRequestHandler<TReq extends Request = Request> = (
  req: TReq,
  res: Response,
  next: NextFunction
) => Promise<unknown>;

export function asyncHandler<TReq extends Request>(fn: AsyncRequestHandler<TReq>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req as TReq, res, next).catch(next);
  };
}
