import * as React from 'react';
import { Card, Badge, Button } from '@ds';

export interface OutreachTask {
  id: string;
  memberId: string;
  kind: string;
  title: string;
  /** Sensitive free text. Accepted in the data shape but NEVER rendered on queue cards (CW-1.4). */
  notes?: string | null;
  dueAt: string;
  status: string;
  dedupeKey: string;
  createdBy?: string;
  createdAt?: string;
}

export interface OutreachTaskListProps {
  tasks: readonly OutreachTask[];
  /** Reference time used to decide overdue state, keeps rendering pure and deterministic. */
  referenceTime: Date;
  /** Member display labels keyed by memberId. */
  memberLabels: Readonly<Record<string, string>>;
  /** Optional assigned coordinator display labels keyed by task id. */
  coordinatorLabels?: Readonly<Record<string, string>>;
  /** Called with the task id when the explicit card action is used. */
  onAction: (taskId: string) => void;
}

const OVERDUE_STATUSES: ReadonlySet<string> = new Set(['OPEN', 'IN_PROGRESS']);

function dedupeTasks(tasks: readonly OutreachTask[]): OutreachTask[] {
  const seen = new Set<string>();
  const result: OutreachTask[] = [];
  for (const task of tasks) {
    if (seen.has(task.dedupeKey)) {
      continue;
    }
    seen.add(task.dedupeKey);
    result.push(task);
  }
  return result;
}

function dueTime(task: OutreachTask): number {
  const value = Date.parse(task.dueAt);
  return Number.isNaN(value) ? Number.POSITIVE_INFINITY : value;
}

function isOverdue(task: OutreachTask, referenceTime: Date): boolean {
  return OVERDUE_STATUSES.has(task.status) && dueTime(task) < referenceTime.getTime();
}

function formatKind(kind: string): string {
  const words = kind.toLowerCase().split(/[_\-\s]+/).filter((w) => w.length > 0).join(' ');
  return words.length > 0 ? words.charAt(0).toUpperCase() + words.slice(1) : kind;
}

function formatDueDate(dueAt: string): string {
  const parsed = new Date(dueAt);
  if (Number.isNaN(parsed.getTime())) {
    return dueAt;
  }
  return parsed.toISOString().slice(0, 10);
}

export function OutreachTaskList(props: OutreachTaskListProps): React.ReactElement {
  const { tasks, referenceTime, memberLabels, coordinatorLabels, onAction } = props;

  const visible = dedupeTasks(tasks)
    .map((task, index) => ({ task, index }))
    .sort((a, b) => {
      const diff = dueTime(a.task) - dueTime(b.task);
      if (diff !== 0 && !Number.isNaN(diff)) {
        return diff;
      }
      return a.index - b.index;
    })
    .map((entry) => entry.task);

  if (visible.length === 0) {
    return <p>No outreach tasks.</p>;
  }

  return (
    <ul aria-label='Outreach queue' style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {visible.map((task) => {
        const memberLabel = memberLabels[task.memberId] ?? 'Unknown member';
        const kindLabel = formatKind(task.kind);
        const coordinator = coordinatorLabels?.[task.id];
        const overdue = isOverdue(task, referenceTime);

        return (
          <li key={task.dedupeKey}>
            <Card as='article' ariaLabel={memberLabel + ', ' + kindLabel}>
              <p>
                <strong>{memberLabel}</strong>
              </p>
              <p>{kindLabel}</p>
              {overdue ? (
                <Badge tone='danger'>Overdue</Badge>
              ) : (
                <p>
                  <span>Due: </span>
                  <time dateTime={task.dueAt}>{formatDueDate(task.dueAt)}</time>
                </p>
              )}
              {coordinator ? <p>Coordinator: {coordinator}</p> : null}
              <Button
                variant='secondary'
                type='button'
                aria-label={'Open task: ' + memberLabel + ', ' + kindLabel}
                onClick={() => onAction(task.id)}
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

export default OutreachTaskList;
