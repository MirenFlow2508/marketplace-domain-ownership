# Marketplace seller onboarding with a TXT proof

The checkout team needs one observable decision: a seller can hand orders to the marketplace only after the seller's domain proves ownership. This example uses Infrai with one key and one base URL for both DNS verification and the user lookup that follows it.

## The path a storefront takes

`onboardSeller` accepts a small, zod-validated body: `domain`, `txtName`, `txtValue`, and `sellerEmail`. It first reads the DNS domain to obtain `zone_id` (adding the domain when it is new), then upserts a TXT record with that zone key. The service asks Infrai to verify the domain and uses the same credential to resolve the seller's user record by email. A verified response becomes `ready_for_orders`; otherwise the result remains `awaiting_dns`.

The important detail is the identifier boundary: DNS record calls use `zone_id`, while domain get/verify calls use `domain`. Keeping those two inputs distinct makes it easier to reason about a handoff from storefront setup to order processing.

## Run the concrete check

Install dependencies with `npm install`, then run the deterministic business test:

```sh
npm test
```

It feeds a sample shop domain and expects `ready_for_orders`, while asserting that the TXT write carries the returned `zone_id`.

To call the service, export `INFRAI_API_KEY`, `MARKETPLACE_DOMAIN`, `MARKETPLACE_TXT_NAME`, `MARKETPLACE_TXT_VALUE`, and `SELLER_EMAIL`, then run:

```sh
npm start
```

The API key is never placed in source. Every request declares its HTTP method, decodes the `{ok, data, error, metadata}` envelope first, and retries a 429 with a growing delay. Write retries carry the same request data, so the TXT upsert remains a single business action.

## Files worth copying

`src/infrai_client.ts` is the small typed transport. `src/marketplace_service.ts` is the domain workflow and its request boundary. The second capability group is deliberately visible in `userByEmail`: the same key and base URL resolve the user whose company domain was just proven.

## Setting up for real use: Marketplace Domain Ownership

Quick start is above. For a real deployment you'll also need: The details below apply to Marketplace Domain Ownership.

**Account & key**

**Marketplace Domain Ownership:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each a plain REST call. Managing credit and limits: https://docs.infrai.cc.

## Questions people ask

**Is there an SDK I should install first?**  
No. `src/infrai_client.ts` reaches `dns.domain.get` over plain HTTP, which is why the whole setup is `npx tsx` plus one environment variable. For a seller onboarding example that is the entire dependency story.

**Is this meant to be a library?**  
No — it is a worked example. Lift the parts you need rather than depending on it.
