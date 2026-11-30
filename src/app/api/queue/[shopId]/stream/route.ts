import { subscribe } from "@/server/queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Server-sent events: new queue drafts arrive at the operator in real time. */
export async function GET(req: Request, { params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  const enc = new TextEncoder();
  let unsub = () => {};
  let ping: ReturnType<typeof setInterval> | undefined;
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(enc.encode("retry: 2000\n\n"));
      unsub = subscribe(shopId, (d) => controller.enqueue(enc.encode(`data: ${JSON.stringify(d)}\n\n`)));
      ping = setInterval(() => controller.enqueue(enc.encode(": ping\n\n")), 20_000);
      req.signal.addEventListener("abort", () => {
        unsub();
        clearInterval(ping);
        try {
          controller.close();
        } catch {}
      });
    },
    cancel() {
      unsub();
      clearInterval(ping);
    },
  });
  return new Response(stream, {
    headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", connection: "keep-alive" },
  });
}
