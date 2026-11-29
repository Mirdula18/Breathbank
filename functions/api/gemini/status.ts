import type { FunctionContext } from '../../../server/env';
import { json, methodNotAllowed } from '../../../server/http';
import { serverModel } from '../../../server/model';

/** GET /api/gemini/status — whether the site holds a Gemini key. Never returns the key. */
export const onRequest = (context: FunctionContext): Response =>
  context.request.method === 'GET'
    ? json({
        enabled: Boolean(context.env.GEMINI_API_KEY?.trim()),
        model: serverModel(context.env),
      })
    : methodNotAllowed('GET');
