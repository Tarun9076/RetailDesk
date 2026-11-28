import { ImageResponse } from "next/og";

const SIZES = new Set([180, 192, 512]);

/**
 * App icons drawn in code, so there are no image files to keep in step with
 * the brand colour. "maskable" icons fill the whole square and keep the
 * mark in the middle, because Android crops them to a circle or squircle.
 *
 * The answer is cached for a year, so the address must change whenever the drawing does: callers
 * add `?v=N` (see manifest.ts and layout.tsx), and the service worker cache is versioned in sw.js.
 */
export async function GET(req: Request, ctx: RouteContext<"/pwa-icon/[size]">) {
  const { size: raw } = await ctx.params;
  const size = Number(raw);
  if (!SIZES.has(size)) return new Response("Not found", { status: 404 });

  const maskable = new URL(req.url).searchParams.get("maskable") === "1";
  // The mark (a case of goods, as in the app's header) fills about half the icon, or less when it is
  // maskable, because Android crops those to a circle or a rounded square.
  const mark = Math.round(size * (maskable ? 0.5 : 0.6));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0b1f4d",
          borderRadius: maskable ? 0 : Math.round(size * 0.22),
        }}
      >
        <svg width={mark} height={mark} viewBox="6 6 20 20" fill="none">
          <path d="M8.5 12.2 16 8.5l7.5 3.7v7.6L16 23.5l-7.5-3.7z" stroke="#ffffff" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M8.5 12.2 16 16l7.5-3.8M16 16v7.5" stroke="#ffffff" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      </div>
    ),
    {
      width: size,
      height: size,
      headers: { "Cache-Control": "public, max-age=31536000, immutable" },
    },
  );
}
