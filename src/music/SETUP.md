# IRIFI

## Shared Spotify playlists

Open /music and press the lock next to Playlists or the mobile selector. Use the same local owner code or hosted diary login as the photo board. Press the lock again to sign out. This editor has a separate in-memory session so signing out does not close the diary. The public site shows the names, artwork and songs of published playlists.

Choose Add playlist and paste a link like https://open.spotify.com/playlist/7wQgOC5tOEXaKaqQcy898f. IRIFI accepts public playlists. Optional artwork is cropped to a square and saved with the playlist. Clear the custom name or choose Restore original cover to undo an override. Changes save immediately. Drag the handle or focus it and use the up and down arrow keys. Removing a playlist only removes the IRIFI entry. Dark R&B is the default while present, even after reordering. To restore it, add the original link below.

### Local development

Run npm run dev with the existing IRI_LOCAL_CODE in .env.local. The /api/irifi route uses the existing owner session and a separate irifi_shelf table in .env.works.sqlite. Visitors using the same server share changes. Vite preview is read-only for local visitors. Local data does not automatically migrate to a hosted database.

### Hosted storage

1. Use the same Supabase project as the diary. With diary.sql already installed, run supabase/irifi.sql there once. It creates a server-only table and a check for a live diary owner session. It does not change diary or gallery data.
2. Deploy api/irifi.js as a Node function at /api/irifi alongside the site. Route API requests before any SPA fallback. A static-only deployment cannot run the editor.
3. Provide VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to the app build and the function. Provide IRIFI_SUPABASE_SERVICE_KEY only to the server using that project's secret or service role key. Keep it out of client variables, source control and browser storage. The API checks the signed-in user's JWT with irifi_owner_active before writes. The server key is used for database access and refreshing published entries. Shared recommendations and legacy audio collections use their original configuration below.
4. Verify an unsigned POST is rejected with 403. Add a public playlist as the owner, lock and open a second browser to check the result.

### Automatic song refresh

Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET on the server only. For playlist access requiring user authorization, set SPOTIFY_REFRESH_TOKEN for the playlist owner from Spotify's [Authorization Code flow](https://developer.spotify.com/personal/documentation/web-api/concepts/authorization-code-flow) for the same app. Use an approved redirect URI and a server-side callback. Store the refresh token in the hosting secret manager. Reauthorize if access expires or is revoked. Never use a VITE_ prefix for secrets. The optional Premium listener session below remains independent.

After initial configuration, restart the local server or deploy the function. Open IRIFI to refresh. While visible, the page checks for changes on focus and once a minute. The server checks Spotify snapshots on demand after five minutes and reads all [playlist item pages](https://developer.spotify.com/documentation/web-api/reference/get-playlists-items) in order when changed. No scheduled job or redeployment is needed for song changes. Local files, unavailable entries and non-track items without supported Spotify track IDs are skipped. The last successful list is retained during API errors. Remove an entry in IRIFI to unpublish it immediately. Changing Spotify privacy alone does not remove cached data.

Without Web API access IRIFI uses Spotify's [oEmbed endpoint](https://developer.spotify.com/documentation/embeds/reference/oembed) for public titles and artwork. An embed can display Spotify's own list but cannot provide IRIFI with individual rows, counts or preview URLs. Existing Dark R&B previews are matched by track URL. Other tracks use Spotify's player when a preview is unavailable. Preview availability, embed controls, account eligibility and full playback depend on Spotify.

Run node --test server/irifi.test.js server/music.test.js to test the local playlist API and recommendations with isolated databases.

## Playback

Open the CD in the locker or visit /music. IRIFI expands the original [Dark R&B playlist](https://open.spotify.com/playlist/7wQgOC5tOEXaKaqQcy898f) into 56 entries from dark-rnb.json. This is the fallback snapshot when a live list is unavailable. It contains track metadata, cover links and preview URLs. No audio is bundled from Spotify.

The existing HTML audio player handles Spotify previews and authorised files. A preview is roughly 30 seconds. Select the three dots by a song to open it in Spotify. Full playback in IRIFI requires the optional Premium setup below. Other owner-supplied Spotify links continue to use the existing embed. Availability depends on the listener and Spotify.

## Shared recommendations

Local development and preview use /api/music-requests with the project's shared SQLite connection. All browsers using the same server share the board. Restart Vite after adding the server module. In development, use the Spotify logo > Owner moderation with IRI_LOCAL_CODE. Open a recommendation's details to delete it. Preview has no local sign-in endpoint.

For a hosted build, configure the music project below and run supabase/music_recommendations.sql after supabase/music.sql. The migration uses the existing music owner identity. Sign in under Settings > Owner moderation. The board refreshes on focus and every 12 seconds while open. New submissions are limited to one per visitor per 15 seconds and 30 per minute globally. Duplicate title and artist pairs are rejected. Each anonymous visitor key can like a song once. This is a basic abuse deterrent. The browser stores the existing anonymous visitor identity and personal library favourites. All recommendation content, likes and counts live on the server.

Run node --test server/music.test.js for the isolated SQLite tests.

## Separate Music owner

1. Create a separate email/password Music user in Supabase Authentication. Use a different user ID from the diary owner. A dedicated project is optional. Disable public account creation in a dedicated project if unnecessary.
2. In supabase/music.sql replace MUSIC_OWNER_UUID with that user's UUID. Run the script once in the Supabase SQL editor. It creates only Music objects. [Row level security](https://supabase.com/docs/guides/database/postgres/row-level-security) allows public reads and restricts writes to that UUID.
3. Set these public build variables in .env.local and in the hosting environment, then restart Vite or rebuild.

```dotenv
VITE_MUSIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_MUSIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

If both are omitted, Music uses the existing VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY when available. Never put a password, service-role key or Spotify secret in the frontend.

4. Unlock Playlists and open Edit music collection and sign in. Choose a case or add a mood playlist. Add an entry, expand it, and enter the title and source. Use a Spotify track, album or playlist URL, or an authorised web-playable HTTPS audio URL. For local authorised files use public/music and enter /music/filename.mp3. Use public artwork URLs only when permitted. Direct audio hosts should support byte ranges. Add artist, cover and notes as appropriate.
5. Add favourite tracks to Currently listening, newest first. Publish collection saves all cases together immediately. Closing without publishing discards edits. Closing signs out. There is no private draft storage. Anyone can read published URLs and notes. Editing here does not change Spotify. For Spotify playlists managed directly on Spotify, edit the playlist there.

## Optional Premium controls

For noncommercial use, register an application with Spotify for the [Web Playback SDK](https://developer.spotify.com/documentation/web-playback-sdk/tutorials/getting-started) and Web API. Register the exact redirect URL for each deployment, e.g. https://example.com/music or http://127.0.0.1:5173/music for local development. Use that exact origin, not localhost. Configure your host to serve the SPA at /music.

Set VITE_SPOTIFY_CLIENT_ID to the public client ID and rebuild. Users must have Premium, authorise playback, and be eligible under the app's [quota mode](https://developer.spotify.com/documentation/web-api/concepts/quota-modes). Development apps restrict access to approved test users. The browser uses [PKCE](https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow). Connect Premium is optional. It starts a separate in-browser Spotify device when the visitor presses play. Sessions end on reload or Disconnect Premium. Device/browser restrictions can still require hardware volume controls.

Playback remains mounted while navigating within IRI-WORLD. Return to IRIFI to pause. Reloading or leaving the site ends playback.
