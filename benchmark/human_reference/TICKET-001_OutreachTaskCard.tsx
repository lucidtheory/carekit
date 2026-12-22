// Human-written reference implementation for TICKET-001.
// Written directly, no generation — the benchmark baseline.
import React, { useMemo } from "react";
import { Card, Badge, Button } from "@ds";

type TicketStatus = "OPEN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type OutreachTask = {
  id: string;
  kind: string;
  title: string;
  dueAt: string;
  status: TicketStatus;
  dedupeKey: string;
  memberLabel: string;
  notes?: string | null;
};

export type OutreachTaskCardListProps = {
  tasks: OutreachTask[];
  now: Date;
  onOpenTask?: (task: OutreachTask) => void;
};

function isOverdue(task: OutreachTask, now: Date): boolean {
  return (task.status === "OPEN" || task.status === "IN_PROGRESS") && new Date(task.dueAt) < now;
}

/** Queue list of outreach tasks, de-duplicated by dedupeKey, with overdue state. */
export function OutreachTaskCardList({ tasks, now, onOpenTask }: OutreachTaskCardListProps) {
  const seen = useMemo(() => new Set<string>(), []);
  const unique = useMemo(() => tasks.filter((task) => {
    if (seen.has(task.dedupeKey)) return false;
    seen.add(task.dedupeKey);
    return true;
  }), [tasks, seen]);
  const sorted = useMemo(() => [...unique].sort((a, b) => {
    const aOverdue = isOverdue(a, now) ? 0 : 1;
    const bOverdue = isOverdue(b, now) ? 0 : 1;
    if (aOverdue !== bOverdue) return aOverdue - bOverdue;
    return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
  }), [unique, now]);
  return (
    <ul aria-label="Outreach queue" style={Styles.list}>
      {sorted.map((task) => (
        <li key={task.dedupeKey}>
          <Card as="article" ariaLabel={`${task.kind} for ${task.memberLabel}`}>
            <div style={Styles.card}>
              <div>
                <strong>{task.memberLabel}</strong> — {task.kind}
                <div style={Styles.taskInfo}>
                  {isOverdue(task, now) ? (
                    <Badge tone="danger">Overdue</Badge>
                  ) : (
                    <span>Due {new Date(task.dueAt).toLocaleDateString("en-US")}</span>
                  )}
                </div>
              </div>
              <Button variant="primary" onClick={() => onOpenTask?.(task)}>
                Open task
              </Button>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

const Styles = {
  card: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  taskInfo: {
    marginTop: 4,
  },
  list: {
    listStyle: "none",
    padding: 0,
    display: "grid",
    gap: 8,
  },
};