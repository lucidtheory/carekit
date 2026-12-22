import React from 'react';
import { describe, it, expect } from '@jest/globals';
import { render, fireEvent } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { TriageSeverityPicker } from './TriageSeverityPicker';

expect.extend(toHaveNoViolations);

describe('TriageSeverityPicker accessibility', () => {
  it('has no axe violations with routine selected', async () => {
    const { container } = render(<TriageSeverityPicker value='routine' onChange={() => undefined} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no axe violations with soon selected', async () => {
    const { container } = render(<TriageSeverityPicker value='soon' onChange={() => undefined} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no axe violations with urgent selected (badge visible)', async () => {
    const { container } = render(<TriageSeverityPicker value='urgent' onChange={() => undefined} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no axe violations after the selection changes', async () => {
    const { container, getByRole } = render(<TriageSeverityPicker value='routine' onChange={() => undefined} />);
    fireEvent.change(getByRole('combobox'), { target: { value: 'urgent' } });
    expect(await axe(container)).toHaveNoViolations();
  });
});
