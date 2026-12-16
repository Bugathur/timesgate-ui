# Divoom Gallery and local media

Divoom Gallery is a built-in TimesGate Controller plugin on the existing page. It uses the unmodified Python library from [servoom](https://github.com/fabkury/servoom), pinned at `4b24be6d184d23ecf07d1f3f7b90d883f1e43003`. The helper runs as a bounded subprocess of the Node backend in the same Docker container. It is not a separate server or a second app. The original controller, renderer and MIT licence are retained; servoom's Apache-2.0 licence is included in `vendor/servoom`.

## Browse and import

Choose category, images/animations, resolution (128×128 by default), popular/newest and optional search text. Paging uses the actual number of records returned rather than assuming a fixed page size. Previews are real decoded Divoom files, including all animation frames. Nothing is synthesized to stand in for a missing original.

Import adds the original binary and decoded outputs to the local library. A content hash prevents duplicate files; source IDs, title, author and source metadata are retained, including multiple origins of identical content. An unknown format remains downloadable as an original and is explicitly marked as not decoded. It is not presented as a successfully decoded animation.

The library supports uploads, rename, delete, GIF/WebP animation previews, PNG exports, original downloads and reuse after restarting the container. `runtime/uploads/library` contains originals, standard exports, individual PNG frames and layer data. `runtime/data/media-library.json` indexes imported assets; `media-cache.json` indexes downloaded previews. Back up these directories with the existing controller data.

## Reuse

- **Show on selected screens:** sends `Device/PlayGif` with the LAN HTTP resource URL through the shared physical-device queue. The device loops the uploaded GIF itself. No continuous frame stream is started.
- **Use as composition background:** fills the existing native editor's `BackgroudGif`. Add static text, clock/date or several HTTP values, save and send using `Draw/SendHttpItemList`.
- **Metric animation states:** an ordinary built-in controller plugin selects idle/active/error assets from a shared source. Short constant-timing loops use the existing Canvas renderer. Longer or variably timed GIFs use the existing SDK's native GIF command once per state and assignment, retaining the complete animation.
- **Custom plugins:** `tg.media.list()`, `tg.media.get(id)`, `await tg.media.frames(id)` (images and original durations), and `tg.media.url(id)` (device-accessible GIF URL). Existing render jobs, panorama offsets, Canvas and update keys remain unchanged. `tg.sources.value(id)` reuses configured HTTP sources.

GIF intervals are limited by the GIF format's 10 ms precision; original millisecond durations and PNG frame order are retained in `decoded.json`, and lossless WebP retains millisecond timing. Uploaded GIF bytes are copied unchanged. Standalone layer files do not contain playback speed; without a matching artwork timing hint their preview uses 100 ms and `timingKnown:false` reports that explicitly. Layer pixels and descriptors are retained separately in `layers/` and `layers.json`.

## Account and cloud operations

You can browse categories, search and download by FileId without an account. If you sign in, the server hashes the password for login and discards it. Only the account UserId and token are stored in `runtime/data/divoom-account.json`, with server-only file permissions. Disconnect clears local credentials without logging the mobile app out.

`Cloud/GalleryInfo` and the clock-store operations may require login. `Channel/StoreClockGetClassify` and `Channel/StoreClockGetList` also require a device bound to that account.

API requests are paced with a 2.1 s gap, one attempt, and a one-minute cooldown for ReturnCode 12. Listing pages are cached for a minute. Cloud listings have server-side depth/rate limits documented by servoom; the app does not impose an extra artificial catalog restriction. File downloads and local reuse are independent of cloud listing authentication.

## Clock resources

The existing Clock faces section includes Assigned clock resources with real decoded previews and import. The Gallery also offers Resources of assigned Clock faces and manual FileId import. `ClockImagePixelId` is fetched from the existing `Channel/Get5LcdInfoV2` integration.

Imported clock artwork may already contain the time, date or weather as pixels. You can reuse the image, but those values cannot be edited as separate text elements.

## Sync and random screensavers

Open **Divoom library and catalog → Download the full collection and random screensavers**. Sync scans available categories at 128×128 first, then other resolutions. For each size, it sorts by popularity on the first pass and by newest on the second. Sign in to browse subscriptions. Sync skips lamp assets. The cloud sometimes returns still images even when asked for animations. These stay in the library but do not enter rotation. The discovery count includes repeated entries across categories. The server does not report a reliable catalog total.

Sync saves progress to `runtime/data/gallery-sync.json` after each step and indexes file paths and bulk import metadata in `runtime/data/gallery-assets.sqlite`. Back up both the data directory and `runtime/uploads/library`. Check for local edits before updating the plugin in `runtime/plugins/gallery`. Automatic sync starts another scan 24 hours after the last one finishes. Downloads pause at the configured limit or when less than 1 GiB remains free. Storage estimates are approximate because derived files can appear after import.

Screensavers use local animations only. Use a card's additional actions to mark favorites or exclude files. Settings let you select screens, exclude categories, limit file duration and configure repeats. By default a screensaver takes over one screen for eight seconds every three to six minutes.

Each eligible screen appears once per shuffled round while the pool stays the same. When possible, the last screen in one round does not start the next. Progress survives restarts. The interval is the minimum plus a random number of seconds from zero to the configured extra delay. Set the extra delay to zero for a fixed schedule.

If the resource screen is next, the controller skips restarting a cycle that would run past the scheduled start. Important alerts take priority. After playback the controller redraws the latest plugin data unless you reassigned the screen manually. Permanent assignments are preserved.
