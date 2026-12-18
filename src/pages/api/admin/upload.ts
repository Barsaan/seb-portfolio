// Issues short-lived upload tokens so the browser can send files straight to
// Vercel Blob (no size limit from the server). Admin only.
import type { APIRoute } from "astro";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { json, requireAdmin } from "../../../lib/admin";

export const prerender = false;

export const POST: APIRoute = async (context) => {
  const body = (await context.request.json()) as HandleUploadBody;

  // Upload-completed callbacks come from Vercel, not the browser.
  if (body.type === "blob.generate-client-token") {
    const denied = await requireAdmin(context);
    if (denied) return denied;
  }

  try {
    const result = await handleUpload({
      body,
      request: context.request,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ["image/*", "video/*"],
        maximumSizeInBytes: 2 * 1024 * 1024 * 1024, // 2 GB
        addRandomSuffix: true,
      }),
      onUploadCompleted: async () => {},
    });
    return json(result);
  } catch (err) {
    return json({ error: (err as Error).message }, 400);
  }
};
