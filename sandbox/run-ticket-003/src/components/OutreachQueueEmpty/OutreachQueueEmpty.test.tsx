import React from 'react';
import { describe, it, expect } from '@jest/globals';
import { render, screen, within } from '@testing-library/react';
import { OutreachQueueEmpty } from './OutreachQueueEmpty';

describe('OutreachQueueEmpty', () => {
  it('AC1: renders a "Caught up" badge when there are zero tasks', () => {
    render(<OutreachQueueEmpty />);
    const card = screen.getByRole('article', { name: 'Outreach queue status' });
    expect(within(card).getByText('Caught up')).toBeTruthy();
  });

  it('AC2: includes an explanatory line and no interactive elements', () => {
    render(<OutreachQueueEmpty />);
    expect(screen.getByText(/no outreach tasks waiting/i)).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
  });

  it('AC3: renders inside the same labelled list structure as a populated queue', () => {
    render(<OutreachQueueEmpty />);
    const list = screen.getByRole('list', { name: 'Outreach queue' });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(within(items[0]).getByRole('article', { name: 'Outreach queue status' })).toBeTruthy();
  });
});
