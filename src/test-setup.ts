import "@testing-library/jest-dom/vitest";
import { expect } from "vitest";
import * as axeMatchers from "jest-axe";

expect.extend(axeMatchers);
