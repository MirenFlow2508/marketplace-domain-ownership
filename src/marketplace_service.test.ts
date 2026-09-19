import assert from "node:assert/strict";
import { onboardSeller } from "./marketplace_service.js";

const calls: Array<{ path: string; method: string }> = [];
const fake = { domainGet: async () => ({ zone_id: "zone_123" }), recordUpsert: async (input: unknown) => { calls.push({ path: JSON.stringify(input), method: "PUT" }); }, domainVerify: async () => ({ verified: true }), userByEmail: async (email: string) => ({ id: "buyer_1", email }) };
const result = await onboardSeller({ domain: "shop.example", txtName: "_marketplace", txtValue: "prove-123", sellerEmail: "buyer@example.com" }, fake as never);
assert.equal(result.state, "ready_for_orders");
assert.equal(calls.length, 1);
assert.match(calls[0].path, /zone_123/);
console.log("domain ownership decision: ready_for_orders");
