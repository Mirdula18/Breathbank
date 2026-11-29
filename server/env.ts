/** Bindings available to the Pages Functions. GEMINI_API_KEY is an encrypted Cloudflare secret. */
export interface Env {
  readonly GEMINI_API_KEY?: string;
  readonly GEMINI_MODEL?: string;
  readonly ALLOWED_ORIGINS?: string;
}

/** The parts of a Pages Function context the handlers use. */
export interface FunctionContext {
  readonly request: Request;
  readonly env: Env;
}
