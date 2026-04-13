import request from 'supertest';

jest.mock('../../src/config/env', () => ({
  env: {
    NODE_ENV: 'test',
    PORT: 3001,
    DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    JWT_SECRET: 'test-secret-at-least-32-characters-long!!',
    JWT_REFRESH_SECRET: 'refresh-secret-at-least-32-characters-long!',
    JWT_ACCESS_EXPIRES_IN: '15m',
    JWT_REFRESH_EXPIRES_IN: '7d',
    LLM_SERVICE_URL: 'http://localhost:8000',
    FRONTEND_URL: 'http://localhost:5173',
    ERROR_MONITOR_WEBHOOK_URL: undefined,
  },
}));

import app from '../../src/app';

describe('app integration', () => {
  it('returns health status', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('protects authenticated routes', async () => {
    const response = await request(app).get('/api/users/me');
    expect(response.status).toBe(401);
  });

  it('returns 404 on unknown routes', async () => {
    const response = await request(app).get('/missing');
    expect(response.status).toBe(404);
  });
});
