import { User } from '../types/user';  

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  scopes: string[];
}

export type AuthState = {
  user: User | null;
  loading: boolean;
  tokens: AuthTokens | null;
  error: Error | null;
};

export type AuthContextValue = {
  user: User | null;
  loading: boolean;
  authenticated: boolean;
  unauthenticated: boolean;
  checkUserSession?: () => Promise<User | null>;
};
