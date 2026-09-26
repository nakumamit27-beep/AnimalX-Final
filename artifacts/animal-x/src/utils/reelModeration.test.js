import test from "node:test";
import assert from "node:assert/strict";
import { validateReelMetadata, validateThumbnailFile } from "./reelModeration.js";

test("accepts wildlife metadata with all supported limits", () => {
  const result = validateReelMetadata({
    title: "Lion cubs in the savanna",
    description: "A pride rests in its habitat.",
    hashtags: "#lion #wildlife",
    category: "Mammals",
    location: "Serengeti",
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.errors, []);
});

test("rejects empty, unrelated and oversized metadata", () => {
  const result = validateReelMetadata({
    title: "A city walk",
    description: "x".repeat(501),
    hashtags: "y".repeat(261),
    category: "Birds",
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((message) => message.includes("500 characters")));
  assert.ok(result.errors.some((message) => message.includes("260 characters")));
  assert.ok(result.errors.some((message) => message.includes("wildlife")));
});

test("rejects explicit and third-party watermark language", () => {
  const explicit = validateReelMetadata({
    title: "Explicit content",
    category: "Mammals",
    hashtags: "#wildlife",
  });
  const copyright = validateReelMetadata({
    title: "Lion documentary",
    description: "BBC Earth watermark",
    category: "Mammals",
  });
  assert.ok(explicit.errors.some((message) => message.includes("Explicit")));
  assert.ok(copyright.errors.some((message) => message.includes("third-party")));
});

test("accepts optional valid thumbnails and rejects bad files", () => {
  assert.equal(validateThumbnailFile(null).ok, true);
  assert.equal(validateThumbnailFile({ type: "image/webp", size: 4096, name: "lion.webp" }).ok, true);
  assert.equal(validateThumbnailFile({ type: "image/svg+xml", size: 4096, name: "image.svg" }).ok, false);
  assert.equal(validateThumbnailFile({ type: "image/png", size: 11 * 1024 * 1024, name: "image.png" }).ok, false);
  assert.equal(validateThumbnailFile({ type: "image/png", size: 2048, name: "instagram-watermark.png" }).ok, false);
});