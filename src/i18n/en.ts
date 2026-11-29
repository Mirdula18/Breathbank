import { enCore } from './enCore';
import { enFeatures } from './enFeatures';

// UI copy (English). AI and rule-based explanations also support Hindi via domain/templates.
export const en = { ...enCore, ...enFeatures } as const;
