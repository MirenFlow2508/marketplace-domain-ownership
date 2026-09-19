type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; message?: string }; metadata?: unknown };

export class InfraiError extends Error {
  public code: string;
  public details: unknown;
  public status: number;
  constructor(code: string, details: unknown, status: number) { super(code); this.code = code; this.details = details; this.status = status; }
}

export class InfraiClient {
  private readonly baseUrl = "https://api.infrai.cc";
  private readonly key: string;
  private readonly fetcher: typeof fetch;
  constructor(key: string, fetcher: typeof fetch = fetch) { this.key = key; this.fetcher = fetcher; }

  async request<T>(path: string, method: string, body?: Record<string, unknown>, query?: Record<string, string>): Promise<T> {
    const url = new URL(this.baseUrl + path);
    for (const [name, value] of Object.entries(query ?? {})) url.searchParams.set(name, value);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const response = await this.fetcher(url, { method, headers: { Authorization: `Bearer ${this.key}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const envelope = await response.json() as Envelope<T>;
      if (!envelope.ok) throw new InfraiError(envelope.error?.code ?? "REQUEST_REJECTED", envelope.error, response.status);
      if (response.status === 429 && attempt < 3) {
        const retryAfter = Number(response.headers.get("retry-after") ?? "0");
        await new Promise((resolve) => setTimeout(resolve, Math.max(retryAfter * 1000, 2 ** attempt * 100)));
        continue;
      }
      if (response.status >= 500) throw new Error(`Infrai transport error: ${response.status}`);
      return envelope.data as T;
    }
    throw new Error("Request retry limit reached");
  }
  domainGet(domain: string) { return this.request<{ zone_id: string }>("/v1/dns/domain/get", "GET", undefined, { domain }); }
  domainAdd(domain: string) { return this.request<{ zone_id: string }>("/v1/dns/domain/add", "POST", { domain }); }
  recordUpsert(input: { zone_id: string; record_type: string; name: string; content: string; ttl?: number }) { return this.request("/v1/dns/record/upsert", "PUT", input); }
  domainVerify(domain: string) { return this.request<{ verified: boolean }>("/v1/dns/domain/verify", "POST", { domain }); }
  userByEmail(email: string) { return this.request<{ id: string; email: string }>("/v1/auth/user/get_by_email", "GET", undefined, { email }); }
}
