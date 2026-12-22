import React from 'react';
import { Card, Badge } from "@ds";

export function OutreachQueueEmpty(): React.ReactElement {
  return (
    <ul aria-label="Outreach queue">
      <li>
        <Card as="article" ariaLabel="Outreach queue status">
          <Badge tone="success">Caught up</Badge>
          <p>You have no outreach tasks waiting. New tasks will appear here.</p>
        </Card>
      </li>
    </ul>
  );
}
