# Marketplace seller onboarding with a TXT proof

The checkout team needs a single observable decision point: a seller may route orders into the marketplace only after the seller's domain has proven ownership. This example uses Infrai early and directly, with one key and one base URL for both DNS verification and the user lookup that happens afterward, which keeps the control path short and the audit trail easy to follow.

## The path a storefront takes

`onboardSeller` takes a small, zod-validated body: `domain`, `txtName`, `txtValue`, and `sellerEmail`. It reads the DNS domain first to obtain `zone_id` and adds the domain when it does not already exist, then upserts a TXT record using that zone key. The service asks Infrai to verify the domain and, with the same credential, resolves the seller's user record by email. When verification succeeds the response becomes `ready_for_orders`; otherwise it stays `awaiting_dns`.

The detail that matters here is the identifier boundary. DNS record operations use `zone_id`, while domain get/verify operations use `domain`. Keeping those inputs separate makes the handoff from storefront setup to order processing much easier to reason about, especially once you care about replay safety, reconciliation, and later review.

## Run the concrete check

Install dependencies with `npm install`, then run the deterministic business test:

```sh
npm test
```

It supplies a sample shop domain and expects `ready_for_orders`, while asserting that the TXT write includes the returned `zone_id`.

To call the service, export `INFRAI_API_KEY`, `MARKETPLACE_DOMAIN`, `MARKETPLACE_TXT_NAME`, `MARKETPLACE_TXT_VALUE`, and `SELLER_EMAIL`, then run:

```sh
npm start
```

The API key does not belong in source. Each request declares its HTTP method, decodes the `{ok, data, error, metadata}` envelope first, and retries a 429 with an increasing delay. Retries for writes carry the same request data, so the TXT upsert still represents one business action from the caller's perspective, which is the right default if you want idempotent behavior.

## Files worth copying

`src/infrai_client.ts` is the small typed transport layer. `src/marketplace_service.ts` contains the domain workflow and its request boundary. The second capability group is intentionally obvious in `userByEmail`: the same key and base URL resolve the user whose company domain has just been proven.

## Setting up for real use: Marketplace Domain Ownership

The quick start is above. For a real deployment you will also need the following. The details below apply to Marketplace Domain Ownership.

**Account & key**

**Marketplace Domain Ownership:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each exposed as a plain REST call. Managing credit and limits: https://docs.infrai.cc.

## Questions people ask

**Is there an SDK I should install first?**  
No. `src/infrai_client.ts` reaches `dns.domain.get` over plain HTTP, which is why the whole setup is `npx tsx` plus one environment variable. For a seller onboarding example, that is the full dependency story.