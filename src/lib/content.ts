// Client-uploaded projects, stored as one JSON file in Vercel Blob.
// Media files (photos, covers, videos) are uploaded straight from the browser
// to Vercel Blob; this file only keeps the list of projects and their URLs.
import { get, put } from "@vercel/blob";

export type SectionSlug = "short-films" | "cinema" | "photos";

export const SECTIONS: { slug: SectionSlug; title: string; format: string; cta: string }[] = [
  { slug: "short-films", title: "Short Films", format: "16:9", cta: "VIEW FILM" },
  { slug: "cinema", title: "Cinema", format: "2.39:1", cta: "SEE PROJECT" },
  { slug: "photos", title: "Photos", format: "PHOTO", cta: "VIEW PHOTO" },
];

export interface UploadedProject {
  id: string;
  section: SectionSlug;
  title: string;
  category: string;
  year: string;
  description: string;
  cover: string | null; // image URL
  video: string | null; // uploaded video file URL
  link: string | null; // external link (YouTube, Vimeo, ...)
  createdAt: string;
}

const PATHNAME = "content/projects.json";

export function hasBlobStorage(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function getProjects(): Promise<UploadedProject[]> {
  if (!hasBlobStorage()) return [];
  try {
    const result = await get(PATHNAME, { access: "public", useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return [];
    const text = await new Response(result.stream).text();
    const data = JSON.parse(text);
    return Array.isArray(data) ? data : [];
  } catch (err) {
    // Not found (nothing uploaded yet) or storage error: show the defaults.
    if (!(err instanceof Error && err.name === "BlobNotFoundError")) {
      console.warn("[content] Failed to read projects:", err);
    }
    return [];
  }
}

export async function saveProjects(projects: UploadedProject[]): Promise<void> {
  await put(PATHNAME, JSON.stringify(projects, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}

const text = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const url = (v: unknown) => {
  const s = text(v, 2000);
  return /^https:\/\//.test(s) ? s : null;
};

// Validates an incoming project from the admin form.
export function parseProject(input: Record<string, unknown>): UploadedProject | string {
  const section = input.section as SectionSlug;
  if (!SECTIONS.some((s) => s.slug === section)) return "Pick a section.";
  const title = text(input.title, 120);
  if (!title) return "Add a title.";
  const project: UploadedProject = {
    id: crypto.randomUUID(),
    section,
    title,
    category: text(input.category, 60),
    year: text(input.year, 4) || String(new Date().getFullYear()),
    description: text(input.description, 1000),
    cover: url(input.cover),
    video: url(input.video),
    link: url(input.link),
    createdAt: new Date().toISOString(),
  };
  if (!project.cover && !project.video) return "Upload a photo/cover image or a video.";
  return project;
}
