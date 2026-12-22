import React from "react";
import { Badge } from "@ds";

export type Severity = "routine" | "soon" | "urgent";

type BadgeTone = "warning" | "neutral" | "success";

export interface SeverityBadgeProps {
  severity: Severity;
}

const toneBySeverity: Readonly<Record<Severity, BadgeTone>> = {
  urgent: "warning",
  soon: "neutral",
  routine: "success",
};

const labelBySeverity: Readonly<Record<Severity, string>> = {
  routine: "Routine",
  soon: "Soon",
  urgent: "Urgent",
};

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({ severity }) => {
  return <Badge tone={toneBySeverity[severity]}>{labelBySeverity[severity]}</Badge>;
};

export default SeverityBadge;
