export interface AppBindings {
  AI?: {
    run: (model: string, input: Record<string, unknown>) => Promise<any>;
  };
  APP_ENV?: string;
  WORKERS_AI_MODEL?: string;
}

export type AppContextEnv = {
  Bindings: AppBindings;
};
