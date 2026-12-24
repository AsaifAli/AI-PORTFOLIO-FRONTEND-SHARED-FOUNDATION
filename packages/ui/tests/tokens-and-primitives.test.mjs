import assert from "node:assert/strict";
import test from "node:test";
import { obsidianTokens } from "../src/tokens.ts";
import { computePointerTilt, staggerDelay } from "../src/motion.ts";

test("obsidianTokens defines typed Obsidian Intelligence color, motion, and product themes", () => {
  assert.equal(obsidianTokens.color.obsidian, "#080a0e");
  assert.equal(obsidianTokens.color.ivory, "#f3eee4");
  assert.equal(obsidianTokens.color.electricOrange, "#ff5c28");
  assert.equal(obsidianTokens.color.acidLime, "#b8f244");
  assert.notEqual(
    obsidianTokens.productThemes.quotesense.accent,
    obsidianTokens.productThemes.flowpilot.accent,
  );
  assert.notEqual(
    obsidianTokens.productThemes.flowpilot.accent,
    obsidianTokens.productThemes.evaluationHarness.accent,
  );
});

test("motion helpers clamp stagger delays and pointer tilt cleanly", () => {
  assert.equal(staggerDelay(0), "0ms");
  assert.equal(staggerDelay(3, 50, 200), "150ms");
  assert.equal(staggerDelay(20, 50, 200), "200ms");

  const center = computePointerTilt(50, 50, { left: 0, top: 0, width: 100, height: 100 }, 6);
  assert.deepEqual(center, { rotateX: 0, rotateY: 0 });

  const corner = computePointerTilt(100, 0, { left: 0, top: 0, width: 100, height: 100 }, 6);
  assert.deepEqual(corner, { rotateX: 6, rotateY: 6 });
});
