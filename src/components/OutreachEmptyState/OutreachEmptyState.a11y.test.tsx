import { describe, it, expect, afterEach } from '@jest/globals';
import { render, cleanup } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { OutreachEmptyState } from './OutreachEmptyState';

expect.extend(toHaveNoViolations);

describe('OutreachEmptyState accessibility', () => {
  afterEach(() => {
    cleanup();
  });

  it('has no axe violations in the default empty state', async () => {
    const { container } = render(<OutreachEmptyState />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('has no axe violations when rendered inside a main landmark', async () => {
    const { container } = render(
      <main>
        <h1>Outreach queue</h1>
        <OutreachEmptyState />
      </main>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
