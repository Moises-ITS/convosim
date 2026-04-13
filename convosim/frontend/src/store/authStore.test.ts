import { beforeEach, describe, expect, it } from 'vitest';
import { useAuthStore } from './authStore';

describe('authStore', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      accessToken: null,
      refreshToken: null,
      sessionExpired: false,
    });
  });

  it('stores and clears auth tokens', () => {
    useAuthStore.getState().setAuth(
      {
        id: 'u1',
        email: 'user@example.com',
        name: 'User',
        role: 'user',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { accessToken: 'access-1', refreshToken: 'refresh-1' }
    );

    const state = useAuthStore.getState();
    expect(state.accessToken).toBe('access-1');
    expect(state.refreshToken).toBe('refresh-1');

    useAuthStore.getState().setTokens({ accessToken: 'access-2' });
    expect(useAuthStore.getState().accessToken).toBe('access-2');

    useAuthStore.getState().clearAuth();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().refreshToken).toBeNull();
  });
});
