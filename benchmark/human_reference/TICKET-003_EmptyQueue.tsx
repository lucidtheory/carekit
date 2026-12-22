// Human-written reference implementation for TICKET-003.
import React from "react";
import { Card, Badge } from "@ds";

/** Calm empty state for a clear outreach queue. No interactive elements. */
export function EmptyQueueState() {
  return (
    <ul aria-label="Outreach queue" style={Styles.list}>
      <li>
        <Card as="article" ariaLabel="Queue empty">
          <Badge tone="success">Caught up</Badge>
          <p style={Styles.message}>
            No open outreach tasks. New tasks will appear here as they are created.
          </p>
        </Card>
      </li>
    </ul>
  );
}

const Styles = {
  list: {
    listStyle: "none",
    padding: 0,
  },
  message: {
    marginBottom: 0,
  },
};
