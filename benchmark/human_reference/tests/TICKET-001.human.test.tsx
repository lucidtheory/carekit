// Human-written reference tests for TICKET-001 — same rigour the workflow demands.
import React from "react";
import { describe, it, expect, jest, afterEach } from "@jest/globals";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { OutreachTaskCardList, type OutreachTask } from "../TICKET-001_OutreachTaskCard";

afterEach(cleanup);

const NOW = new Date("2025-06-15T12:00:00Z");

function task(overrides: Partial<OutreachTask>): OutreachTask {
  return {
    id: "t1", kind: "OUTREACH_CALL", title: "Call", dueAt: "2025-06-20T00:00:00Z",
    status: "OPEN", dedupeKey: "k1", memberLabel: "Member One", ...overrides,
  };
}

describe("OutreachTaskCardList (human reference)", () => {
  it("AC1: renders one card per dedupeKey when duplicates exist", () => {
    render(<OutreachTaskCardList now={NOW} tasks={[task({}), task({ id: "t2" }), task({ dedupeKey: "k2", memberLabel: "Member Two" })]} />);
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("AC2: open task past due shows danger-tone Overdue badge", () => {
    render(<OutreachTaskCardList now={NOW} tasks={[task({ dueAt: "2025-06-01T00:00:00Z" })]} />);
    expect(screen.getByText("Overdue")).toBeInTheDocument();
  });

  it("AC3: completed past-due task shows no badge; future task shows due date", () => {
    render(<OutreachTaskCardList now={NOW} tasks={[
      task({ dedupeKey: "a", status: "COMPLETED", dueAt: "2025-06-01T00:00:00Z", memberLabel: "Member A" }),
      task({ dedupeKey: "b", dueAt: "2025-07-01T00:00:00Z", memberLabel: "Member B" }),
    ]} />);
    expect(screen.queryByText("Overdue")).not.toBeInTheDocument();
    expect(screen.getAllByText(/Due/).length).toBeGreaterThan(0);
  });

  it("AC4: member label, kind and action control present; notes never rendered", () => {
    render(<OutreachTaskCardList now={NOW} tasks={[task({ notes: "secret phrased note" })]} />);
    expect(screen.getByText(/Member One/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open task/i })).toBeInTheDocument();
    expect(screen.queryByText(/secret phrased note/)).not.toBeInTheDocument();
  });

  it("AC5: list semantics present and action fires with the task", () => {
    const onOpen = jest.fn();
    render(<OutreachTaskCardList now={NOW} tasks={[task({})]} onOpenTask={onOpen} />);
    expect(screen.getByRole("list", { name: /outreach queue/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /open task/i }));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: "t1" }));
  });
});
