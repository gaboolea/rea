import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifySignature } from "../src/lib/payments/signature.ts";

test("webhook: acepta solo firmas auténticas", () => {
  const secret = "secreto",
    ts = "1704908010";
  const v1 = createHmac("sha256", secret)
    .update(`id:123456;request-id:req-1;ts:${ts};`)
    .digest("hex");
  assert.ok(verifySignature(`ts=${ts},v1=${v1}`, "req-1", "123456", secret));
  assert.ok(!verifySignature(`ts=${ts},v1=${v1}`, "req-1", "999", secret));
  assert.ok(!verifySignature(`ts=${ts},v1=${v1}`, "req-1", "123456", "otro"));
  assert.ok(!verifySignature(`ts=${ts},v1=zz`, "req-1", "123456", secret));
  assert.ok(!verifySignature(null, null, null, secret));
});
