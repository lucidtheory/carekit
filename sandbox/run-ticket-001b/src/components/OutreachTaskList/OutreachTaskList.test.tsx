import * as React from 'react';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { OutreachTaskList, type OutreachTask } from './OutreachTaskList';

afterEach(() => {
  cleanup();
});

const REF = new Date('2025-06-15T12:00:00Z');

const memberLabels: Readonly<Record<string, string>> = {
  m1: 'Avery Stone',
  m2: 'Jordan Reyes',
};

function makeTask(overrides: Partial<OutreachTask> & Pick<OutreachTask, 'id'>): OutreachTask {
  return {
    memberId: 'm1',
    kind: 'OUTREACH',
    title: 'Call member',
    notes: 'SECRET-PHI-NOTE',
    dueAt: '2025-07-01T09:00:00Z',
    status: 'OPEN',
    dedupeKey: 'key-' + overrides.id,
    ...overrides,
  };
}

function renderList(tasks: OutreachTask[], onAction: (id: string) => void = () => undefined) {
  return render(
    <OutreachTaskList tasks={tasks} referenceTime={REF} memberLabels={memberLabels} onAction={onAction} />,
  );
}

describe('OutreachTaskList', () => {
  it('AC1 renders exactly one card per dedupeKey', () => {
    renderList([
      makeTask({ id: 'a', dedupeKey: 'same' }),
      makeTask({ id: 'b', dedupeKey: 'same' }),
      makeTask({ id: 'c', dedupeKey: 'other', memberId: 'm2' }),
    ]);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });

  it('AC2 shows a danger Overdue badge for past-due OPEN or IN_PROGRESS tasks', () => {
    renderList([
      makeTask({ id: 'a', dueAt: '2025-06-01T09:00:00Z', status: 'OPEN' }),
      makeTask({ id: 'b', dueAt: '2025-06-02T09:00:00Z', status: 'IN_PROGRESS', memberId: 'm2' }),
      makeTask({ id: 'c', dueAt: '2025-06-03T09:00:00Z', status: 'COMPLETED' }),
    ]);
    expect(screen.getAllByText('Overdue')).toHaveLength(2);
  });

  it('AC3 shows the due date and no Overdue badge for tasks not yet due', () => {
    renderList([makeTask({ id: 'a', dueAt: '2025-07-01T09:00:00Z' })]);
    expect(screen.queryByText('Overdue')).toBeNull();
    expect(screen.getByText('2025-07-01')).toBeTruthy();
  });

  it('AC4 shows member label, kind and an action control, and never renders notes', () => {
    renderList([makeTask({ id: 'a', kind: 'MEDICATION_REVIEW' })]);
    expect(screen.getByText('Avery Stone')).toBeTruthy();
    expect(screen.getByText('Medication review')).toBeTruthy();
    expect(screen.getByRole('button', { name: /open task/i })).toBeTruthy();
    expect(screen.queryByText(/SECRET-PHI-NOTE/)).toBeNull();
    expect(document.body.textContent ?? '').not.toContain('SECRET-PHI-NOTE');
  });

  it('AC5 uses list semantics and a keyboard-operable action control', () => {
    const onAction = jest.fn();
    renderList([makeTask({ id: 'a' }), makeTask({ id: 'b', memberId: 'm2' })], onAction);
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    const first = buttons[0];
    expect(first).toBeDefined();
    if (first) {
      expect(first.getAttribute('tabindex')).not.toBe('-1');
      first.focus();
      expect(document.activeElement).toBe(first);
      fireEvent.click(first);
    }
    expect(onAction).toHaveBeenCalledTimes(1);

    for (const article of screen.getAllByRole('article')) {
      expect(article.getAttribute('tabindex')).toBeNull();
      expect(article.getAttribute('role')).toBeNull();
    }
  });
});
