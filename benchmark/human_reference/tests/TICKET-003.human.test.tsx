import React from "react";
import { describe, it, expect, afterEach } from "@jest/globals";
import { render, screen, cleanup } from "@testing-library/react";
import { EmptyQueueState } from "../TICKET-003_EmptyQueue";

afterEach(cleanup);

describe("EmptyQueueState (human reference)", () => {
  it("AC1: renders calm caught-up messaging", () => {
    render(<EmptyQueueState />);
    expect(screen.getByText(/caught up/i)).toBeInTheDocument();
    expect(screen.getByText(/no open outreach tasks/i)).toBeInTheDocument();
  });

  it("AC2: contains no interactive elements", () => {
    render(<EmptyQueueState />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("AC3: keeps queue list semantics", () => {
    render(<EmptyQueueState />);
    expect(screen.getByRole("list", { name: /outreach queue/i })).toBeInTheDocument();
  });
});
