# Instagram Reels auto-sync

The Reels tab pulls the client's latest reels from his Behold.so feed
(`https://feeds.behold.so/na5PwJdGQYcHF49YRD4M`, set in `src/lib/instagram.ts`).

- Vercel caches `/projects` with ISR and re-renders it at most once an hour.
- Behold's free plan refreshes the feed from Instagram once a day and returns
  the latest 6 posts, so a new reel appears on the site within about a day.
- New reels show first; the hardcoded list in `ProjectsGallery.astro` fills the
  rest of the grid (20 total). If Behold fails, the hardcoded list is shown.
- Free plan: 1,200 feed requests a month. Hourly ISR uses about 720.

The client manages the Instagram connection at behold.so. If he disconnects it
or the feed is paused, the site keeps working with the hardcoded list.

To switch feeds, set `BEHOLD_FEED_URL` in Vercel. The official Instagram API
(`INSTAGRAM_ACCESS_TOKEN`) is still supported as an alternative.
