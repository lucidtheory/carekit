import type { ReactElement } from 'react';
import { Card, Badge } from '@ds';

/**
 * Empty state for the outreach queue (CW-1). Uses the same list structure as a
 * populated queue: a <ul> containing <li> items, each holding a Card rendered
 * as an <article> with an accessible name. Contains no interactive elements.
 */
export function OutreachEmptyState(): ReactElement {
  return (
    <ul aria-label='Outreach queue'>
      <li>
        <Card as='article' ariaLabel='Outreach queue is clear'>
          <Badge tone='success'>Caught up</Badge>
          <p>You have no outreach tasks waiting. New tasks will appear here.</p>
        </Card>
      </li>
    </ul>
  );
}
