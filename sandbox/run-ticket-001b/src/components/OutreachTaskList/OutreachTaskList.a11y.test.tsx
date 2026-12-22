import * as React from 'react';
import { afterEach, describe, expect, it } from '@jest/globals';
import { cleanup, render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { OutreachTaskList, type OutreachTask } from './OutreachTaskList';

expect.extend(toHaveNoViolations);

afterEach(() => {
  cleanup();
});

const REF = new Date('2025-06-15T12:00:00Z');

const memberLabels: Readonly<Record<string, string>> = {
  m1: 'Avery Stone',
  m2: 'Jordan Reyes',
  m3: 'Sam Okafor',
};

const coordinatorLabels: Readonly<Record<string, string>> = {
  t1: 'Coordinator Lee',
  t2: 'Coordinator Kim',
};

function makeTask(overrides: Partial<OutreachTask> & Pick<OutreachTask, 'id'>): OutreachTask {
  return {
    memberId: 'm1',
    kind: 'OUTREACH',
    title: 'Call member',
    notes: 'PRIVATE-NOTE-CONTENT',
    dueAt: '2025-07-01T09:00:00Z',
    status: 'OPEN',
    dedupeKey: 'key-' + overrides.id,
    ...overrides,
  };
}

describe('OutreachTaskList accessibility', () => {
  it('has no axe violations for a mixed list with coordinator labels and duplicates', async () => {
    const tasks: OutreachTask[] = [
      makeTask({ id: 't1', memberId: 'm1', dueAt: '2025-06-01T09:00:00Z', dedupeKey: 'dup' }),
      makeTask({ id: 't1b', memberId: 'm1', dueAt: '2025-06-01T09:00:00Z', dedupeKey: 'dup' }),
      makeTask({ id: 't2', memberId: 'm2', status: 'IN_PROGRESS', dueAt: '2025-06-10T09:00:00Z' }),
      makeTask({ id: 't3', memberId: 'm3', kind: 'MEDICATION_REVIEW', dueAt: '2025-08-01T09:00:00Z' }),
    ];
    const { container } = render(
      <OutreachTaskList
        tasks={tasks}
        referenceTime={REF}
        memberLabels={memberLabels}
        coordinatorLabels={coordinatorLabels}
        onAction={() => undefined}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no axe violations for an overdue-only list', async () => {
    const { container } = render(
      <OutreachTaskList
        tasks={[makeTask({ id: 't1', dueAt: '2025-06-01T09:00:00Z' })]}
        referenceTime={REF}
        memberLabels={memberLabels}
        onAction={() => undefined}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no axe violations for an upcoming-only list', async () => {
    const { container } = render(
      <OutreachTaskList
        tasks={[makeTask({ id: 't3', memberId: 'm3' })]}
        referenceTime={REF}
        memberLabels={memberLabels}
        onAction={() => undefined}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no axe violations for an empty list', async () => {
    const { container } = render(
      <OutreachTaskList tasks={[]} referenceTime={REF} memberLabels={memberLabels} onAction={() => undefined} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
