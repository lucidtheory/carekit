import { fireEvent, render, screen, within } from "@testing-library/react";
import { OutreachTaskList, type OutreachTask } from "./OutreachTaskList";

const NOW = new Date("2026-12-17T12:00:00Z");

const memberLabels: Record<string, string> = {
  mem_001: "Member A",
  mem_002: "Member B",
  mem_003: "Member C",
};

function makeTask(overrides: Partial<OutreachTask> & Pick<OutreachTask, "id">): OutreachTask {
  return {
    memberId: "mem_001",
    kind: "OUTREACH",
    title: "Weekly check-in call",
    notes: null,
    dueAt: "2026-12-18T15:00:00Z",
    status: "OPEN",
    dedupeKey: `key_${overrides.id}`,
    ...overrides,
  };
}

describe("OutreachTaskList", () => {
  it("AC1: renders exactly one card per dedupeKey", () => {
    const tasks = [
      makeTask({ id: "task_101", dedupeKey: "dup" }),
      makeTask({ id: "task_102", dedupeKey: "dup" }),
      makeTask({ id: "task_103", memberId: "mem_002", kind: "MEDICATION_REVIEW", dedupeKey: "other", dueAt: "2026-12-28T17:00:00Z" }),
    ];
    render(<OutreachTaskList tasks={tasks} now={NOW} memberLabels={memberLabels} />);
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("AC2: shows an Overdue badge for past-due OPEN or IN_PROGRESS tasks", () => {
    const tasks = [
      makeTask({ id: "a", dueAt: "2026-12-15T10:00:00Z", status: "OPEN" }),
      makeTask({ id: "b", memberId: "mem_002", dueAt: "2026-12-16T10:00:00Z", status: "IN_PROGRESS" }),
      makeTask({ id: "c", memberId: "mem_003", dueAt: "2026-12-14T10:00:00Z", status: "COMPLETED" }),
    ];
    render(<OutreachTaskList tasks={tasks} now={NOW} memberLabels={memberLabels} />);
    expect(screen.getAllByText("Overdue")).toHaveLength(2);
    const completedCard = screen.getByRole("article", { name: "Outreach task for Member C" });
    expect(within(completedCard).queryByText("Overdue")).not.toBeInTheDocument();
  });

  it("AC3: shows the due date and no Overdue badge when not yet due", () => {
    render(
      <OutreachTaskList
        tasks={[makeTask({ id: "task_104", dueAt: "2026-12-18T15:00:00Z" })]}
        now={NOW}
        memberLabels={memberLabels}
      />
    );
    expect(screen.queryByText("Overdue")).not.toBeInTheDocument();
    expect(screen.getByText("Due Dec 18, 2026")).toBeInTheDocument();
  });

  it("AC4: shows member label, kind and an action control, and never renders notes", () => {
    const secret = "SENSITIVE-FREE-TEXT-NOTE";
    render(
      <OutreachTaskList
        tasks={[makeTask({ id: "task_105", kind: "FOLLOW_UP", notes: secret })]}
        now={NOW}
        memberLabels={memberLabels}
      />
    );
    expect(screen.getByText("Member A")).toBeInTheDocument();
    expect(screen.getByText("Follow-up")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open task/i })).toBeInTheDocument();
    expect(screen.queryByText(secret)).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toContain(secret);
  });

  it("AC5: uses list semantics and keyboard-operable action controls", () => {
    const onAction = jest.fn();
    const tasks = [
      makeTask({ id: "t1", dedupeKey: "k1" }),
      makeTask({ id: "t2", memberId: "mem_002", dedupeKey: "k2", dueAt: "2026-12-20T10:00:00Z" }),
    ];
    render(<OutreachTaskList tasks={tasks} now={NOW} memberLabels={memberLabels} onAction={onAction} />);
    expect(screen.getByRole("list", { name: "Outreach queue" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);

    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      button.focus();
      expect(button).toHaveFocus();
      expect(button).not.toHaveAttribute("tabindex", "-1");
    }
    fireEvent.click(buttons[0]);
    expect(onAction).toHaveBeenCalledWith("t1");
  });
});
