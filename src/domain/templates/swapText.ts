import type { Swap } from '../swaps/types';
import type { Language } from './labels';
import { swapParams, type ParamsContext } from './params';
import { SWAP_TEXT_EN, type SwapText } from './swapTextEn';
import { SWAP_TEXT_HI } from './swapTextHi';

const TEXT = { en: SWAP_TEXT_EN, hi: SWAP_TEXT_HI } as const;

/** Rule-based title and explanation for a swap, used without AI and as the AI fallback. */
export const swapText = (
  swap: Swap,
  ctx: ParamsContext & { readonly language: Language },
): SwapText => TEXT[ctx.language][swap.kind](swapParams(swap, ctx));
