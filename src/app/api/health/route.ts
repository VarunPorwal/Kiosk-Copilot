import { providerStatus } from "@/server/providers";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ ok: true, version: "0.1.0", providers: providerStatus() });
}
