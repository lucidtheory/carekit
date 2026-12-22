import { describe, it, expect, afterEach } from '@jest/globals';
import { render, screen, within, cleanup } from '@testing-library/react';
import { OutreachEmptyState } from './OutreachEmptyState';

describe('OutreachEmptyState', () => {
  afterEach(() => {
    cleanup();
  });

  it('AC1: renders a success badge reading "Caught up"', () => {
    render(<OutreachEmptyState />);
    expect(screen.getByText('Caught up')).toBeTruthy();
  });

  it('AC2: includes an explanatory line and no interactive elements', () => {
    render(<OutreachEmptyState />);
    expect(screen.getByText(/no outreach tasks are waiting|no outreach tasks waiting/i)).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('AC3: renders inside the same list region semantics as a populated queue', () => {
    render(<OutreachEmptyState />);
    const list = screen.getByRole('list', { name: 'Outreach queue' });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(within(items[0]).getByRole('article', { name: 'Outreach queue is clear' })).toBeTruthy();
  });
});
