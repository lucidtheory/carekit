import React, { useState } from 'react';
import { describe, it, expect, jest, afterEach } from '@jest/globals';
import { render, screen, fireEvent, within, cleanup } from '@testing-library/react';
import { TriageSeverityPicker, Severity } from './TriageSeverityPicker';

afterEach(() => {
  cleanup();
});

function Harness({ initial = 'routine' }: { initial?: Severity }): React.ReactElement {
  const [value, setValue] = useState<Severity>(initial);
  return <TriageSeverityPicker value={value} onChange={setValue} />;
}

describe('TriageSeverityPicker', () => {
  it('AC1: offers exactly the controlled severity set routine, soon, urgent', () => {
    render(<Harness />);
    const options = screen.getAllByRole('option');
    expect(options.map((o) => (o as HTMLOptionElement).value)).toEqual(['routine', 'soon', 'urgent']);
    expect(options.map((o) => o.textContent)).toEqual(['Routine', 'Soon', 'Urgent']);
  });

  it('AC2: is labelled and keyboard operable', () => {
    render(<Harness />);
    const select = screen.getByRole('combobox', { name: 'Triage severity' }) as HTMLSelectElement;
    expect(select.tabIndex).not.toBe(-1);
    select.focus();
    expect(document.activeElement).toBe(select);
  });

  it('AC3: selecting urgent shows a warning-tone badge reading Urgent', () => {
    render(<Harness />);
    const status = screen.getByRole('status');
    expect(within(status).queryByText('Urgent')).toBeNull();
    fireEvent.change(screen.getByRole('combobox', { name: 'Triage severity' }), { target: { value: 'urgent' } });
    expect(within(screen.getByRole('status')).getByText('Urgent')).toBeTruthy();
  });

  it('AC4: free-text severity entry is not possible', () => {
    const onChange = jest.fn<(next: Severity) => void>();
    render(<TriageSeverityPicker value='routine' onChange={onChange} />);
    expect(screen.queryByRole('textbox')).toBeNull();
    const select = screen.getByRole('combobox', { name: 'Triage severity' });
    expect(select.tagName).toBe('SELECT');
    fireEvent.change(select, { target: { value: 'critical' } });
    expect(onChange).not.toHaveBeenCalled();
  });
});
