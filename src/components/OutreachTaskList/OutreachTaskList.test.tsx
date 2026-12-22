import React from 'react';
import { describe, it, expect, jest, afterEach } from '@jest/globals';
import { render, screen, within, fireEvent, cleanup } from '@testing-library/react';
import { OutreachTaskList, type OutreachTask } from './OutreachTaskList';

const REFERENCE = new Date('2025-06-15T12:00:00Z');
const SECRET_NOTES = 'SECRET-PHI-NOTE-TEXT';

function makeTask(overrides: Partial<OutreachTask>): OutreachTask {
  return {
    id: 't1',
    memberId: 'm1',
    memberLabel: 'Member A',
    kind: 'OUTREACH',
    title: 'Call member',
    notes: SECRET_NOTES,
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

describe('OutreachTaskList', () => {
  it('AC1: renders exactly one card per dedupeKey', () => {
    const tasks = [
      makeTask({ id: 'a', dedupeKey: 'k1' }),
      makeTask({ id: 'b', dedupeKey: 'k1' }),
      makeTask({ id: 'c', memberLabel: 'Member B', dedupeKey: 'k2' }),
    ];
    render(<OutreachTaskList tasks={tasks} referenceTime={REFERENCE} onOpenTask={() => undefined} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('AC2: shows an Overdue badge for past-due OPEN and IN_PROGRESS tasks', () => {
    const tasks = [
      makeTask({ id: 'a', dedupeKey: 'k1', dueAt: '2025-06-10T09:00:00Z', status: 'OPEN' }),
      makeTask({ id: 'b', dedupeKey: 'k2', memberLabel: 'Member B', dueAt: '2025-06-11T09:00:00Z', status: 'IN_PROGRESS' }),
    ];
    render(<OutreachTaskList tasks={tasks} referenceTime={REFERENCE} onOpenTask={() => undefined} />);
    expect(screen.getAllByText('Overdue')).toHaveLength(2);
  });

  it('AC2: does not mark a past-due task with a non-active status as overdue', () => {
    const tasks = [makeTask({ dueAt: '2025-06-10T09:00:00Z', status: 'COMPLETED' })];
    render(<OutreachTaskList tasks={tasks} referenceTime={REFERENCE} onOpenTask={() => undefined} />);
    expect(screen.queryByText('Overdue')).toBeNull();
  });

  it('AC3: shows the due date and no Overdue badge when not yet due', () => {
    render(<OutreachTaskList tasks={[makeTask({})]} referenceTime={REFERENCE} onOpenTask={() => undefined} />);
    expect(screen.queryByText('Overdue')).toBeNull();
    expect(screen.getByText('2025-06-20')).not.toBeNull();
  });

  it('AC4: shows member label, kind and an action control, and never renders notes', () => {
    const { container } = render(
      <OutreachTaskList tasks={[makeTask({})]} referenceTime={REFERENCE} onOpenTask={() => undefined} />,
    );
    expect(screen.getByText('Member A')).not.toBeNull();
    expect(screen.getByText('Outreach')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Open task for Member A' })).not.toBeNull();
    expect(screen.queryByText(SECRET_NOTES)).toBeNull();
    expect(container.textContent ?? '').not.toContain(SECRET_NOTES);
  });

  it('AC5: uses list semantics and every card action is keyboard reachable and operable', () => {
    const onOpenTask = jest.fn();
    const tasks = [
      makeTask({ id: 'a', dedupeKey: 'k1' }),
      makeTask({ id: 'b', dedupeKey: 'k2', memberLabel: 'Member B' }),
    ];
    render(<OutreachTaskList tasks={tasks} referenceTime={REFERENCE} onOpenTask={onOpenTask} />);

    const list = screen.getByRole('list', { name: 'Outreach queue' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button.tabIndex).toBeGreaterThanOrEqual(0);
      button.focus();
      expect(document.activeElement).toBe(button);
    }

    fireEvent.click(screen.getByRole('button', { name: 'Open task for Member B' }));
    expect(onOpenTask).toHaveBeenCalledWith('b');
  });

  it('AC5: the card itself is not a button', () => {
    render(<OutreachTaskList tasks={[makeTask({})]} referenceTime={REFERENCE} onOpenTask={() => undefined} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});
