import type { ReactElement } from "react";
import { Card, Badge, Button } from "@ds";

export type OutreachTaskKind = "OUTREACH" | "ASSESSMENT" | "MEDICATION_REVIEW" | "FOLLOW_UP";

export interface OutreachTask {
  id: string;
  memberId: string;
  kind: OutreachTaskKind;
  title: string;
  /** Sensitive free text (may contain PHI). Never rendered on queue cards. */
  notes?: string | null;
  dueAt: string;
  status: string;
  dedupeKey: string;
}

export interface OutreachTaskListProps {
  tasks: readonly OutreachTask[];
  /** Reference time; the render is deterministic given this value. */
  now: Date;
  /** Member display labels keyed by memberId. */
  memberLabels: Readonly<Record<string, string>>;
  onAction?: (taskId: string) => void;
}

const KIND_LABELS: Record<OutreachTaskKind, string> = {
  OUTREACH: "Outreach",
  ASSESSMENT: "Assessment",
  MEDICATION_REVIEW: "Medication review",
  FOLLOW_UP: "Follow-up",
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function isOverdue(task: OutreachTask, now: Date): boolean {
  const active = task.status === "OPEN" || task.status === "IN_PROGRESS";
  return active && Date.parse(task.dueAt) < now.getTime();
}

function dedupeAndSort(tasks: readonly OutreachTask[]): OutreachTask[] {
  const seen = new Set<string>();
  const unique: OutreachTask[] = [];
  for (const task of tasks) {
    if (seen.has(task.dedupeKey)) {
      continue;
    }
    seen.add(task.dedupeKey);
    unique.push(task);
  }
  return unique.sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
}

export function OutreachTaskList({ tasks, now, memberLabels, onAction }: OutreachTaskListProps): ReactElement {
  const visible = dedupeAndSort(tasks);

  if (visible.length === 0) {
    return <p>No outreach tasks in your queue.</p>;
  }

  return (
    <ul aria-label="Outreach queue" style={{ listStyle: "none", padding: 0, margin: 0 }}>
      {visible.map((task) => {
        const memberLabel = memberLabels[task.memberId] ?? "Unknown member";
        const kindLabel = KIND_LABELS[task.kind];
        const overdue = isOverdue(task, now);
        return (
          <li key={task.dedupeKey}>
            <Card as="article" ariaLabel={`${kindLabel} task for ${memberLabel}`}>
              <p>{memberLabel}</p>
              <p>{kindLabel}</p>
              {overdue ? (
                <Badge tone="danger">Overdue</Badge>
              ) : (
                <p>{`Due ${dateFormatter.format(new Date(task.dueAt))}`}</p>
              )}
              <Button
                type="button"
                variant="secondary"
                aria-label={`Open task for ${memberLabel}, ${kindLabel}`}
                onClick={() => onAction?.(task.id)}
              >
                Open task
              </Button>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
