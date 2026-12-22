// Human-written reference implementation for TICKET-001.
// Written directly, no generation — the benchmark baseline.
import React from "react";
import { Card, Badge, Button } from "@ds";

export type OutreachTask = {
  id: string;
  kind: string;
  title: string;
  dueAt: string;
  status: "OPEN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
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
  const seen = new Set<string>();
  const unique = tasks.filter((t) => {
    if (seen.has(t.dedupeKey)) return false;
    seen.add(t.dedupeKey);
    return true;
  });
  const sorted = [...unique].sort((a, b) => {
    const ao = isOverdue(a, now) ? 0 : 1;
    const bo = isOverdue(b, now) ? 0 : 1;
    if (ao !== bo) return ao - bo;
    return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
  });
  return (
    <ul aria-label="Outreach queue" style={{ listStyle: "none", padding: 0, display: "grid", gap: 8 }}>
      {sorted.map((t) => (
        <li key={t.dedupeKey}>
          <Card as="article" ariaLabel={`${t.kind} for ${t.memberLabel}`}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <strong>{t.memberLabel}</strong> — {t.kind}
                <div style={{ marginTop: 4 }}>
                  {isOverdue(t, now) ? (
                    <Badge tone="danger">Overdue</Badge>
                  ) : (
                    <span>Due {new Date(t.dueAt).toLocaleDateString("en-US")}</span>
                  )}
                </div>
              </div>
              <Button variant="primary" onClick={() => onOpenTask?.(t)}>
                Open task
              </Button>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
