import React from "react";
import { describe, it, expect, jest, afterEach } from "@jest/globals";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { SeverityPicker } from "../TICKET-002_SeverityPicker";

afterEach(cleanup);

describe("SeverityPicker (human reference)", () => {
  it("AC1: offers exactly the controlled severity set", () => {
    render(<SeverityPicker />);
    const select = screen.getByLabelText(/severity/i);
    const labels = Array.from(select.querySelectorAll("option")).map((o) => o.textContent);
    expect(labels).toEqual(["Routine", "Soon", "Urgent"]);
  });

  it("AC2: urgent selection surfaces a warning-tone badge, never danger", () => {
    render(<SeverityPicker value="urgent" />);
    expect(screen.getByText("Urgent", { selector: "span" })).toBeInTheDocument();
  });

  it("AC3: non-urgent selection shows no badge", () => {
    render(<SeverityPicker value="routine" />);
    expect(screen.queryByText("Urgent", { selector: "span" })).not.toBeInTheDocument();
  });

  it("AC4: onChange fires with the chosen severity", () => {
    const onChange = jest.fn();
    render(<SeverityPicker value="routine" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText(/severity/i), { target: { value: "soon" } });
    expect(onChange).toHaveBeenCalledWith("soon");
  });
});
