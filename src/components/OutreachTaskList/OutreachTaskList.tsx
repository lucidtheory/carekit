import React from 'react';
import { Card, Badge, Button } from '@ds';

export type TaskKind = 'OUTREACH' | 'ASSESSMENT' | 'MEDICATION_REVIEW' | 'FOLLOW_UP';

export interface OutreachTask {
  id: string;
  memberId: string;
  /** Member display label supplied by the caller (not part of the Task type). */
  memberLabel: string;
  kind: TaskKind;
  title: string;
  /** May contain PHI. Present on the type only so callers can pass a Task through; NEVER rendered. */
  notes?: string | null;
  dueAt: string;
  status: string;
  /** Server-computed dedupe key. */
  dedupeKey: string;
  /** Assigned coordinator display label, supplied by the caller. */
  coordinatorLabel?: string;
}

export interface OutreachTaskListProps {
  tasks: readonly OutreachTask[];
  /** Reference time used to decide overdue state; keeps render pure and deterministic. */
  referenceTime: Date;
  onOpenTask: (taskId: string) => void;
}

const KIND_LABELS: Record<TaskKind, string> = {
  OUTREACH: 'Outreach',
  ASSESSMENT: 'Assessment',
  MEDICATION_REVIEW: 'Medication review',
  FOLLOW_UP: 'Follow-up',
};

function dueTime(task: OutreachTask): number {
  return Date.parse(task.dueAt);
}

export function isOverdue(task: OutreachTask, referenceTime: Date): boolean {
  const active = task.status === 'OPEN' || task.status === 'IN_PROGRESS';
  const due = dueTime(task);
  return active && !Number.isNaN(due) && due < referenceTime.getTime();
}

/** De-duplicates by dedupeKey (first occurrence wins) and orders by dueAt ascending. */
export function prepareQueue(tasks: readonly OutreachTask[]): OutreachTask[] {
  const seen = new Set<string>();
  const unique: OutreachTask[] = [];
  for (const task of tasks) {
    if (seen.has(task.dedupeKey)) continue;
    seen.add(task.dedupeKey);
    unique.push(task);
  }
  return unique.sort((a, b) => {
    const da = dueTime(a);
    const db = dueTime(b);
    if (Number.isNaN(da) && Number.isNaN(db)) return 0;
    if (Number.isNaN(da)) return 1;
    if (Number.isNaN(db)) return -1;
    return da - db;
  });
}

function formatDueDate(task: OutreachTask): string {
  const due = dueTime(task);
  return Number.isNaN(due) ? 'unknown' : new Date(due).toISOString().slice(0, 10);
}

interface CardProps {
  task: OutreachTask;
  overdue: boolean;
  onOpenTask: (taskId: string) => void;
}

function OutreachTaskCard({ task, overdue, onOpenTask }: CardProps): React.ReactElement {
  const kindLabel = KIND_LABELS[task.kind];
  const dueText = formatDueDate(task);
  return (
    <Card as='article' ariaLabel={`${kindLabel} task for ${task.memberLabel}`}>
      <p>
        <strong>{task.memberLabel}</strong>
      </p>
      <p>{kindLabel}</p>
      {overdue ? (
        <Badge tone='danger'>Overdue</Badge>
      ) : (
        <p>
          Due <time dateTime={dueText}>{dueText}</time>
        </p>
      )}
      {task.coordinatorLabel ? <p>Coordinator: {task.coordinatorLabel}</p> : null}
      <Button
        variant='secondary'
        type='button'
        aria-label={`Open task for ${task.memberLabel}`}
        onClick={() => onOpenTask(task.id)}
      >
        Open task
      </Button>
    </Card>
  );
}

export function OutreachTaskList({ tasks, referenceTime, onOpenTask }: OutreachTaskListProps): React.ReactElement {
  const queue = prepareQueue(tasks);
  if (queue.length === 0) {
    return <p>No outreach tasks.</p>;
  }
  return (
    <ul aria-label='Outreach queue'>
      {queue.map((task) => (
        <li key={task.dedupeKey}>
          <OutreachTaskCard task={task} overdue={isOverdue(task, referenceTime)} onOpenTask={onOpenTask} />
        </li>
      ))}
    </ul>
  );
}
