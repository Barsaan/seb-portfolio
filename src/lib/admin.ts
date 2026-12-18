import type { APIContext, AstroGlobal } from "astro";
import { createHash } from "node:crypto";
import { createClerkClient } from "@clerk/backend";

// Only this email can use /admin. Override with ADMIN_EMAIL in Vercel.
export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "cbseban@gmail.com").toLowerCase();

export type AdminCheck = "signed-out" | "forbidden" | "ok" | "not-configured";

// Vercel's Clerk integration names the public key for Next.js.
export const clerkPublishableKey = () =>
  process.env.PUBLIC_CLERK_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || "";

export interface AdminAuth {
  status: AdminCheck;
  // Set when Clerk needs a quick redirect to sync the session (dev instances).
  handshake?: Response;
}

export async function getAdminAuth(context: APIContext | AstroGlobal): Promise<AdminAuth> {
  const secretKey = process.env.CLERK_SECRET_KEY;
  const publishableKey = clerkPublishableKey();
  if (!secretKey || !publishableKey) return { status: "not-configured" };

  const clerk = createClerkClient({ secretKey, publishableKey });
  const state = await clerk.authenticateRequest(context.request, {
    authorizedParties: [context.url.origin],
  });

  if (state.status === "handshake") {
    const location = state.headers.get("location");
    return {
      status: "signed-out",
      handshake: location ? new Response(null, { status: 307, headers: state.headers }) : undefined,
    };
  }

  const userId = state.status === "signed-in" ? state.toAuth().userId : null;
  if (!userId) return { status: "signed-out" };

  const user = await clerk.users.getUser(userId);
  const ok = user.emailAddresses.some(
    (e) => e.emailAddress.toLowerCase() === ADMIN_EMAIL && e.verification?.status === "verified"
  );
  return { status: ok ? "ok" : "forbidden" };
}

export async function checkAdmin(context: APIContext | AstroGlobal): Promise<AdminCheck> {
  return (await getAdminAuth(context)).status;
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

export async function requireAdmin(context: APIContext): Promise<Response | null> {
  const check = await checkAdmin(context);
  if (check === "signed-out") return json({ error: "Please sign in." }, 401);
  if (check === "forbidden") return json({ error: "This account can't upload." }, 403);
  if (check === "not-configured") return json({ error: "Sign-in isn't set up yet." }, 503);
  return null;
}

// Ask Vercel to re-render the cached /projects page right away.
export async function revalidateProjects(context: APIContext): Promise<void> {
  // Must match the bypassToken computed in astro.config.mjs.
  const secret = process.env.CLERK_SECRET_KEY;
  if (!secret) return;
  const token = createHash("sha256").update(`isr-bypass:${secret}`).digest("hex");
  try {
    await fetch(new URL("/projects", context.url.origin), {
      headers: { "x-prerender-revalidate": token },
    });
  } catch (err) {
    console.warn("[admin] Revalidate failed:", err);
  }
}
