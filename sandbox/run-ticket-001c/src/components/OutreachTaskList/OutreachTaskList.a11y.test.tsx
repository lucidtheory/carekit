import { render } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import { OutreachTaskList, type OutreachTask } from "./OutreachTaskList";

expect.extend(toHaveNoViolations);

const NOW = new Date("2026-12-17T12:00:00Z");

const memberLabels: Record<string, string> = {
  mem_001: "Member A",
  mem_002: "Member B",
  mem_003: "Member C",
};

const upcoming: OutreachTask[] = [
  { id: "task_101", memberId: "mem_001", kind: "OUTREACH", title: "Weekly check-in call", notes: null, dueAt: "2026-12-18T15:00:00Z", status: "OPEN", dedupeKey: "k1" },
  { id: "task_103", memberId: "mem_002", kind: "MEDICATION_REVIEW", title: "Med reconciliation", notes: null, dueAt: "2026-12-28T17:00:00Z", status: "OPEN", dedupeKey: "k3" },
];

const overdue: OutreachTask[] = [
  { id: "task_201", memberId: "mem_003", kind: "FOLLOW_UP", title: "A1c result review", notes: null, dueAt: "2026-12-15T16:00:00Z", status: "IN_PROGRESS", dedupeKey: "k4" },
  ...upcoming,
];

describe("OutreachTaskList accessibility", () => {
  it("has no axe violations with upcoming tasks", async () => {
    const { container } = render(
      <OutreachTaskList tasks={upcoming} now={NOW} memberLabels={memberLabels} onAction={() => undefined} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations with an overdue task", async () => {
    const { container } = render(
      <OutreachTaskList tasks={overdue} now={NOW} memberLabels={memberLabels} onAction={() => undefined} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations when empty", async () => {
    const { container } = render(
      <OutreachTaskList tasks={[]} now={NOW} memberLabels={memberLabels} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
