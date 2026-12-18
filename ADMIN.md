# Upload page (/admin)

The client uploads his own projects at `/admin`.

- **Who can sign in:** only `cbseban@gmail.com` (change with `ADMIN_EMAIL`).
  He signs in with a code sent to that inbox (Clerk).
- **What he can add:** Short Films, Cinema and Photos, each with a title,
  category, year, story/description, a photo or cover image, and either a video
  file or a video link (YouTube/Vimeo). Picking several photos in Photos makes
  one card per photo.
- **Where files go:** straight from his browser to Vercel Blob. The project list
  is stored in Blob as `content/projects.json`.
- **When it shows up:** right away. Saving refreshes the cached `/projects` page.
  A section with no uploads keeps showing the sample cards.

## Setup in Vercel (one time)

1. Project → Storage → Create → **Blob** (public) → connect to this project.
   This adds `BLOB_READ_WRITE_TOKEN`.
2. Project → Integrations / Marketplace → **Clerk** → install and connect to
   this project. This adds the Clerk keys.
3. In the Clerk dashboard → Configure → Email: make sure "Email verification
   code" sign-in is on.
4. Redeploy.

Vercel's free plan includes 1 GB of Blob storage, so large video files fill it
fast — prefer YouTube/Vimeo links for long films.
