import { User, AuthTokens } from '../types';
export declare function register(email: string, name: string, password: string): Promise<{
    user: Omit<User, 'hashed_password'>;
    tokens: AuthTokens;
}>;
export declare function login(email: string, password: string): Promise<{
    user: Omit<User, 'hashed_password'>;
    tokens: AuthTokens;
}>;
export declare function refresh(rawToken: string): Promise<AuthTokens>;
export declare function logout(userId: string, rawToken: string): Promise<void>;
//# sourceMappingURL=auth.service.d.ts.map