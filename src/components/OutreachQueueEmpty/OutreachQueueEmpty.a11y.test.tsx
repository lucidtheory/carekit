import React from 'react';
import { describe, it, expect } from '@jest/globals';
import { render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { OutreachQueueEmpty } from './OutreachQueueEmpty';

expect.extend(toHaveNoViolations);

describe('OutreachQueueEmpty accessibility', () => {
  it('has no axe violations when rendered standalone', async () => {
    const { container } = render(<OutreachQueueEmpty />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no axe violations inside a page landmark with a heading', async () => {
    const { container } = render(
      <main>
        <h1>Outreach</h1>
        <OutreachQueueEmpty />
      </main>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
