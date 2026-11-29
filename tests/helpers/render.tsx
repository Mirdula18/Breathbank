import { render, type RenderResult } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import axe from 'axe-core';
import type { ReactElement } from 'react';
import { expect } from 'vitest';

export const setup = (ui: ReactElement): RenderResult & { user: UserEvent } => ({
  user: userEvent.setup(),
  ...render(ui),
});

/** Runs axe on a container (colour contrast needs a real browser and is checked in E2E). */
export const expectNoAxeViolations = async (container: Element): Promise<void> => {
  const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.length.toString()}`)).toEqual([]);
};
