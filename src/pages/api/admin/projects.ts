import type { APIRoute } from "astro";
import { del } from "@vercel/blob";
import { getProjects, parseProject, saveProjects } from "../../../lib/content";
import { json, requireAdmin, revalidateProjects } from "../../../lib/admin";

export const prerender = false;

export const GET: APIRoute = async (context) => {
  const denied = await requireAdmin(context);
  if (denied) return denied;
  return json(await getProjects());
};

export const POST: APIRoute = async (context) => {
  const denied = await requireAdmin(context);
  if (denied) return denied;

  const parsed = parseProject(await context.request.json());
  if (typeof parsed === "string") return json({ error: parsed }, 400);

  const projects = await getProjects();
  projects.unshift(parsed);
  await saveProjects(projects);
  await revalidateProjects(context);
  return json(parsed, 201);
};

export const DELETE: APIRoute = async (context) => {
  const denied = await requireAdmin(context);
  if (denied) return denied;

  const id = context.url.searchParams.get("id");
  const projects = await getProjects();
  const project = projects.find((p) => p.id === id);
  if (!project) return json({ error: "Not found." }, 404);

  await saveProjects(projects.filter((p) => p.id !== id));
  // Remove the uploaded files too (ignore files that live elsewhere).
  const files = [project.cover, project.video].filter(
    (u): u is string => !!u && u.includes(".blob.vercel-storage.com/")
  );
  if (files.length) await del(files).catch(() => {});
  await revalidateProjects(context);
  return json({ ok: true });
};
