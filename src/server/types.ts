import type { UserRole } from '../shared/types';

export interface AppBindings {
  DB: D1Database;
  KV?: KVNamespace;
  R2?: R2Bucket;
  AI?: {
    run: (model: string, input: Record<string, unknown>) => Promise<any>;
  };
  SESSION_SECRET?: string;
  APP_ENV?: string;
  APP_URL?: string;
  AI_PROVIDER?: string;
  OPENAI_API_KEY?: string;
  OPENAI_BASE_URL?: string;
  OPENAI_MODEL?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  LIVEKIT_URL?: string;
  LIVEKIT_API_KEY?: string;
  LIVEKIT_API_SECRET?: string;
  PAYMENT_MODE?: string;
  VIDEO_PROVIDER?: string;
  ALLOW_DEV_MOCK_AI?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  emailVerified: boolean;
  preferredLanguage: string;
}

export interface AppVariables {
  user: AuthUser | null;
  sessionId: string | null;
}

export type AppContextEnv = {
  Bindings: AppBindings;
  Variables: AppVariables;
};
