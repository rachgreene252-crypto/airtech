// The discipline chips on /company (phones and tablets) put a small label
// on each system's colour. readableTextOn must give every one of them at
// least 4.5:1, the WCAG AA level for small text (2026-12-14 audit: white on
// the amber Electrical chip was 2.3:1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { contrastRatio, readableTextOn } from "../src/lib/contrast.ts";
import { SYSTEM_COLOR } from "../src/components/engineering/model.ts";

test("contrastRatio matches known WCAG values", () => {
  assert.equal(contrastRatio("#000000", "#ffffff").toFixed(1), "21.0");
  assert.equal(contrastRatio("#ffffff", "#ffffff"), 1);
  assert.equal(contrastRatio("#767676", "#ffffff").toFixed(2), "4.54");
});

test("every system colour gets a chip label of at least 4.5:1", () => {
  for (const [system, colour] of Object.entries(SYSTEM_COLOR)) {
    const ratio = contrastRatio(colour, readableTextOn(colour));
    assert.ok(ratio >= 4.5, `${system} ${colour}: ${ratio.toFixed(2)}:1`);
  }
});
