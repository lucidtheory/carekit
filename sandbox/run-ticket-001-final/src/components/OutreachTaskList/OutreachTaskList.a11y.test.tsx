import React from 'react';
import { describe, it, expect, afterEach } from '@jest/globals';
import { render, cleanup } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { OutreachTaskList, type OutreachTask } from './OutreachTaskList';

expect.extend(toHaveNoViolations);

function expectNoViolations(results: unknown): void {
  (expect(results) as unknown as { toHaveNoViolations: () => void }).toHaveNoViolations();
}

const REFERENCE = new Date('2025-06-15T12:00:00Z');

function makeTask(overrides: Partial<OutreachTask>): OutreachTask {
  return {
    id: 't1',
    memberId: 'm1',
    memberLabel: 'Member A',
    kind: 'OUTREACH',
    title: 'Call member',
    dueAt: '2025-06-20T09:00:00Z',
    status: 'OPEN',
    dedupeKey: 'k1',
    coordinatorLabel: 'Coordinator Z',
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
});

describe('OutreachTaskList accessibility', () => {
  it('has no axe violations for an overdue card', async () => {
    const { container } = render(
      <OutreachTaskList tasks={[makeTask({ dueAt: '2025-06-10T09:00:00Z' })]} referenceTime={REFERENCE} onOpenTask={() => undefined} />,
    );
    expectNoViolations(await axe(container));
  });

  it('has no axe violations for a not-yet-due card', async () => {
    const { container } = render(
      <OutreachTaskList tasks={[makeTask({})]} referenceTime={REFERENCE} onOpenTask={() => undefined} />,
    );
    expectNoViolations(await axe(container));
  });

  it('has no axe violations for a mixed, de-duplicated list', async () => {
    const tasks = [
      makeTask({ id: 'a', dedupeKey: 'k1', dueAt: '2025-06-10T09:00:00Z' }),
      makeTask({ id: 'b', dedupeKey: 'k1', dueAt: '2025-06-10T09:00:00Z' }),
      makeTask({ id: 'c', memberLabel: 'Member B', kind: 'FOLLOW_UP', dedupeKey: 'k2' }),
    ];
    const { container } = render(
      <OutreachTaskList tasks={tasks} referenceTime={REFERENCE} onOpenTask={() => undefined} />,
    );
    expectNoViolations(await axe(container));
  });

  it('has no axe violations for the empty state', async () => {
    const { container } = render(
      <OutreachTaskList tasks={[]} referenceTime={REFERENCE} onOpenTask={() => undefined} />,
    );
    expectNoViolations(await axe(container));
  });
});
