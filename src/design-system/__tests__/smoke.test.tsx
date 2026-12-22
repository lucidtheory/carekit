import { render, screen } from "@testing-library/react";
import { Button, Badge, Card, TextInput, Select, Modal } from "..";

test("design system smoke: primitives render with correct roles and names", () => {
  render(
    <Card>
      <Badge tone="danger">Overdue</Badge>
      <Button variant="primary">Call member</Button>
    </Card>
  );
  expect(screen.getByRole("button", { name: "Call member" })).toBeInTheDocument();
  expect(screen.getByText("Overdue")).toBeInTheDocument();
});

test("TextInput wires label and error alert", () => {
  render(<TextInput label="Member need" error="Required" />);
  const input = screen.getByRole("textbox", { name: "Member need" });
  expect(input).toHaveAttribute("aria-invalid", "true");
  expect(screen.getByRole("alert")).toHaveTextContent("Required");
});

test("Select renders labelled options", () => {
  render(<Select label="Severity" options={[{ value: "urgent", label: "Urgent" }]} />);
  expect(screen.getByRole("combobox", { name: "Severity" })).toBeInTheDocument();
});

test("Modal traps with dialog role and title name", () => {
  render(<Modal open title="Confirm" onClose={() => {}}><button>x</button></Modal>);
  expect(screen.getByRole("dialog", { name: "Confirm" })).toBeInTheDocument();
});
