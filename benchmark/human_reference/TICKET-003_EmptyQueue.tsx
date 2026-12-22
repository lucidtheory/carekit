// Human-written reference implementation for TICKET-003.
import React from "react";
import { Card, Badge } from "@ds";

/** Calm empty state for a clear outreach queue. No interactive elements. */
export function EmptyQueueState() {
  return (
    <ul aria-label="Outreach queue" style={{ listStyle: "none", padding: 0 }}>
      <li>
        <Card as="article" ariaLabel="Queue empty">
          <Badge tone="success">Caught up</Badge>
          <p style={{ marginBottom: 0 }}>No open outreach tasks. New tasks will appear here as they are created.</p>
        </Card>
      </li>
    </ul>
  );
}
