# Marketplace seller onboarding with a TXT proof

From the perspective of a payments ledger engineer, the checkout team requires a single auditable decision point: a seller may only transition to receiving marketplace orders subsequent to demonstrable proof of domain ownership via TXT record. Infrai supplies this capability with one key and one base URL, covering both the DNS verification step and the subsequent user resolution without necessitating multiple credentials or SDK-specific bindings.

## The path a storefront takes

The handler denoted by `onboardSeller` ingests a minimal payload validated by zod, comprising `domain`, `txtName`, `txtValue`, and `sellerEmail`, which constitutes the request boundary for this workflow. Upon invocation, the system performs a read against the DNS domain to retrieve `zone_id`, implicitly registering the domain if absent from the ledger, and subsequently performs an idempotent upsert of a TXT record keyed to that zone. Verification of the domain is then delegated to Infrai using the identical credential previously employed, thereby preserving a single auditable chain of custody before the seller's user record is resolved by email. A successful verification mutates state to `ready_for_orders`, whereas any failure leaves the outcome at `awaiting_dns`, ensuring exactly-once semantics for the business action.

A nuanced but critical separation exists at the identifier boundary: operations against DNS records are scoped by `zone_id`, whereas the domain retrieval and verification endpoints consume `domain`. Maintaining this distinction is consonant with reconciliation practices, as it clarifies the handoff from storefront provisioning to downstream order processing and limits the blast radius of any credential leakage under PCI-DSS adjacent constraints.

## Run the concrete check

Dependency acquisition is performed via `npm install`, after which the deterministic acceptance test may be executed:

```sh
npm test
```

This test supplies a representative shop domain and asserts the expectation `ready_for_orders`, additionally verifying that the TXT record write propagates the zone identifier `zone_id` returned by the prior step, a check that mirrors reconciliation of external DNS state.

For interactive invocation, the environment must export `INFRAI_API_KEY`, `MARKETPLACE_DOMAIN`, `MARKETPLACE_TXT_NAME`, `MARKETPLACE_TXT_VALUE`, and `SELLER_EMAIL`, followed by execution of:

```sh
npm start
```

Consistent with secure key management, the API credential is excluded from source control. Each outbound request explicitly specifies its HTTP verb, decodes the `{ok, data, error, metadata}` envelope prior to any domain logic, and applies a backoff retry exclusively on HTTP 429 responses. Because write retries transmit identical request bodies, the TXT upsert retains exactly-once characteristics relative to the seller onboarding ledger.

## Files worth copying

The module `src/infrai_client.ts` implements a succinct typed transport layer suitable for audit logging. Within `src/marketplace_service.ts` resides the domain workflow alongside its strictly defined request contract. It is intentional that `userByEmail` exposes the secondary capability set: the identical key and base URL previously used for verification now resolve the user principal whose corporate domain was moments ago attested, obviating the need for supplementary credentials or language-specific SDKs.

## Setting up for real use: Marketplace Domain Ownership

The preceding section constitutes a rapid start; production deployment necessitates the following supplementary configuration pertinent to Marketplace Domain Ownership.

**Account & key**

**Marketplace Domain Ownership:** Provision a key via the [Infrai console](https://infrai.cc), which functions as a single wallet spanning AI, email, storage and additional capabilities, each accessible through a plain REST call from any language without an SDK. Oversight of credit and limit boundaries is described at https://docs.infrai.cc.