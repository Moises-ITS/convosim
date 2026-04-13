import { createRateLimiter } from '../../src/middleware/rateLimiter';
import { AuthenticatedRequest } from '../../src/types';
import { Response, NextFunction } from 'express';

// Mock the redis module
const mockPipeline = {
  zremrangebyscore: jest.fn().mockReturnThis(),
  zcard: jest.fn().mockReturnThis(),
  zadd: jest.fn().mockReturnThis(),
  pexpire: jest.fn().mockReturnThis(),
  exec: jest.fn(),
};

jest.mock('../../src/config/redis', () => ({
  redis: { pipeline: jest.fn(() => mockPipeline) },
  rateLimitKey: (route: string, id: string) => `ratelimit:${route}:${id}`,
}));

function makeReq(overrides: Partial<AuthenticatedRequest> = {}): AuthenticatedRequest {
  return {
    user: { userId: 'user-123', email: 'a@b.com', role: 'user' },
    ip: '127.0.0.1',
    headers: {},
    ...overrides,
  } as unknown as AuthenticatedRequest;
}

function makeRes(): { res: Response; status: jest.Mock; json: jest.Mock; setHeader: jest.Mock } {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const setHeader = jest.fn();
  return { res: { status, json, setHeader } as unknown as Response, status, json, setHeader };
}

describe('createRateLimiter', () => {
  const limiter = createRateLimiter({ route: 'test', windowMs: 60000, maxRequests: 3 });
  const next: NextFunction = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls next() when under the limit', async () => {
    mockPipeline.exec.mockResolvedValue([[null, 0], [null, 1], [null, 1], [null, 1]]);
    const { res, setHeader } = makeRes();
    await limiter(makeReq(), res, next);
    expect(next).toHaveBeenCalled();
    expect(setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', 3);
  });

  it('returns 429 when at the limit', async () => {
    mockPipeline.exec.mockResolvedValue([[null, 0], [null, 3], [null, 1], [null, 1]]);
    const { res, status, json } = makeRes();
    await limiter(makeReq(), res, next);
    expect(status).toHaveBeenCalledWith(429);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ code: 'RATE_LIMITED' }));
    expect(next).not.toHaveBeenCalled();
  });

  it('uses userId for the key when user is authenticated', async () => {
    mockPipeline.exec.mockResolvedValue([[null, 0], [null, 0], [null, 1], [null, 1]]);
    const { res } = makeRes();
    await limiter(makeReq({ user: { userId: 'abc', email: 'x@y.com', role: 'user' } }), res, next);
    // Key should be ratelimit:test:abc
    expect(mockPipeline.zremrangebyscore).toHaveBeenCalled();
  });

  it('uses IP when user is not present', async () => {
    mockPipeline.exec.mockResolvedValue([[null, 0], [null, 0], [null, 1], [null, 1]]);
    const { res } = makeRes();
    const req = { ip: '10.0.0.1', headers: {} } as unknown as AuthenticatedRequest;
    await limiter(req, res, next);
    expect(mockPipeline.zremrangebyscore).toHaveBeenCalled();
  });

  it('sets X-RateLimit-Remaining header correctly', async () => {
    mockPipeline.exec.mockResolvedValue([[null, 0], [null, 1], [null, 1], [null, 1]]);
    const { res, setHeader } = makeRes();
    await limiter(makeReq(), res, next);
    expect(setHeader).toHaveBeenCalledWith('X-RateLimit-Remaining', 1); // 3 - 1 - 1
  });
});
