// Unit tests for the project-enquiry rules (src/lib/enquiry.ts), run with
// `npm test` (Node's built-in test runner; Node 22.18+ runs the .ts import
// directly). They pin the 2026-12-14 fix: every step is checked against the
// same schema the server action enforces, so nothing that passes a step
// can be rejected on Send with only "check the earlier steps".
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  enquirySchema,
  FIELD_STEP,
  firstInvalidStep,
  isAllowedAttachment,
  stepErrors,
} from "../src/lib/enquiry.ts";

const valid = {
  intent: ["hvac"],
  name: "Asha Shrestha",
  company: "QA Builders",
  designation: "",
  email: "asha@example.com",
  phone: "+977 1 5319999",
  projectName: "",
  location: "Lalitpur",
  industry: "",
  projectStage: "",
  budget: "",
  website: "",
  message: "",
};

test("a complete enquiry passes every step and the server schema", () => {
  assert.equal(enquirySchema.safeParse(valid).success, true);
  for (const step of [0, 1, 2]) assert.deepEqual(stepErrors(valid, step), {});
  assert.equal(firstInvalidStep(valid), -1);
});

test("no option chosen is caught on the first step", () => {
  const input = { ...valid, intent: [] };
  assert.ok(stepErrors(input, 0).intent);
  assert.equal(firstInvalidStep(input), 0);
});

test("contact fields are checked on the contact step, by the server's rules", () => {
  const cases = [
    ["phone", { phone: "01-5319999 ext 12" }],
    ["phone", { phone: "12345" }],
    ["email", { email: "a@b.c" }],
    ["email", { email: "not-an-email" }],
    ["name", { name: "N".repeat(130) }],
    ["name", { name: "A" }],
    ["company", { company: "   " }],
    ["designation", { designation: "D".repeat(121) }],
  ];
  for (const [field, change] of cases) {
    const input = { ...valid, ...change };
    assert.equal(enquirySchema.safeParse(input).success, false, `server should reject ${JSON.stringify(change)}`);
    assert.ok(stepErrors(input, 1)[field], `step 2 should flag ${field} for ${JSON.stringify(change)}`);
    assert.equal(firstInvalidStep(input), 1);
  }
});

test("project fields are checked on the project step", () => {
  for (const [field, change] of [
    ["message", { message: "x".repeat(5001) }],
    ["projectName", { projectName: "p".repeat(201) }],
    ["budget", { budget: "b".repeat(121) }],
  ]) {
    const input = { ...valid, ...change };
    assert.ok(stepErrors(input, 2)[field], `step 3 should flag ${field}`);
    assert.equal(firstInvalidStep(input), 2);
  }
  assert.deepEqual(stepErrors({ ...valid, message: "x".repeat(5000) }, 2), {});
});

test("a step only reports its own fields", () => {
  const input = { ...valid, intent: [], phone: "abc", message: "x".repeat(6000) };
  assert.deepEqual(Object.keys(stepErrors(input, 0)), ["intent"]);
  assert.deepEqual(Object.keys(stepErrors(input, 1)), ["phone"]);
  assert.deepEqual(Object.keys(stepErrors(input, 2)), ["message"]);
  assert.equal(firstInvalidStep(input), 0);
});

test("every field the visitor fills in belongs to a step", () => {
  const fields = Object.keys(enquirySchema.shape).filter((f) => f !== "website");
  for (const f of fields) assert.ok(FIELD_STEP[f] !== undefined, `${f} has no step, so the form would never show its error`);
});

test("attachment types: documents allowed, executables refused", () => {
  for (const name of ["plan.pdf", "PLAN.PDF", "a.dwg", "b.dxf", "c.jpeg", "d.xlsx", "e.zip"]) assert.equal(isAllowedAttachment(name), true, name);
  for (const name of ["run.exe", "plan.pdf.exe", "script.sh", "page.html", "noext"]) assert.equal(isAllowedAttachment(name), false, name);
});
