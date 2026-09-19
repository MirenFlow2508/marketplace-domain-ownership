import { z } from "zod";
import { InfraiClient, InfraiError } from "./infrai_client.js";

export const onboardingBody = z.object({ domain: z.string().min(1), txtName: z.string().min(1), txtValue: z.string().min(1), sellerEmail: z.string().email() });
export type OnboardingBody = z.infer<typeof onboardingBody>;

export async function onboardSeller(input: OnboardingBody, client: InfraiClient) {
  const body = onboardingBody.parse(input);
  let zone: { zone_id: string };
  try { zone = await client.domainGet(body.domain); } catch (error) {
    if (!(error instanceof InfraiError) || error.status !== 404) throw error;
    zone = await client.domainAdd(body.domain);
  }
  await client.recordUpsert({ zone_id: zone.zone_id, record_type: "TXT", name: body.txtName, content: body.txtValue, ttl: 300 });
  const verification = await client.domainVerify(body.domain);
  const buyer = await client.userByEmail(body.sellerEmail);
  return { state: verification.verified ? "ready_for_orders" : "awaiting_dns", zone_id: zone.zone_id, buyer };
}

if (process.argv[1]?.endsWith("marketplace_service.ts")) {
  const input = onboardingBody.parse({ domain: process.env.MARKETPLACE_DOMAIN, txtName: process.env.MARKETPLACE_TXT_NAME, txtValue: process.env.MARKETPLACE_TXT_VALUE, sellerEmail: process.env.SELLER_EMAIL });
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("INFRAI_API_KEY is required");
  onboardSeller(input, new InfraiClient(key)).then((result) => console.log(JSON.stringify(result, null, 2))).catch((error) => { console.error(error); process.exitCode = 1; });
}
