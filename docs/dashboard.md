# Dashboards

Each dashboard is a controller plugin. Choose a theme, configure the data source, select the screens and click **Assign and update**. The controller keeps updating the displays after you close the browser. The plugin preview uses a server-generated GIF, while the theme gallery renders in the browser. Each plugin's advanced settings include a minimum send interval.

The default theme is **Midnight**. **Global theme** applies to widgets set to **Inherit**. Use **Widget theme** to override it, or style individual screens when the same widget appears on several. If a theme disappears, the panel drops its pin and inherits the global theme. Each widget has an **Animation** switch. Resource and GitHub pages still rotate when animation is off.

**Random global theme at midnight** picks a different theme at midnight in the controller's time zone. Enabling it or manually changing the theme keeps the current choice until midnight. After a missed midnight the controller changes themes once at startup. Widget overrides survive the change.

## Theme gallery

Open **Themes**. The top row shows the last confirmed theme for each screen on the selected device. A name may be blank until the first successful send. Numbers on cards indicate where a theme is in use.

In **Gallery**, select a widget to compare it across themes. **All screens** shows one theme per row across Uptime, Paseo, Calendar, Host Resources and GitHub Activity. Scroll horizontally on phones. S, M and L only change preview scale.

The gallery starts with demo data. Select active, idle or error, or use **Automatic** to cycle through them. **Current** uses the latest controller data. Switch back to demo data if a widget is disabled or has not received a reading yet.

Click a preview to enlarge it and choose a different widget below the image. Use the left and right arrow keys to change themes and Esc to close. **Pause** affects the gallery only. Browsing, searching, sorting and filtering do not change the device.

### Favorites and rotation

- The colored dot shows the edge-light accent. The enlarged preview includes its color code.
- ▶ indicates animation support. Motion may depend on activity. The gallery can show motion even when device animation is off.
- Click ☆ to add a favorite or ★ to remove it.
- Click ↻ to exclude a theme from random selection on all devices, or ⊘ to restore it. You can still apply it manually.
- Use **Select** for bulk actions. **Enable all** clears global exclusions. **Keep favorites only** excludes all other themes currently in the catalog. Later changes to favorites do not change that selection. New themes are enabled automatically.

For finer control, open a theme, expand **Configure exclusions for this theme**, select widgets or screens and save. Widget exclusions follow the widget across devices. Screen exclusions apply to a position on the selected device. For example, exclude Outrun for resources but keep it for the clock. **Enable all** preserves these rules. To clear them, use **Select → Reset screen and widget exclusions**.

### Assign a theme

In the enlarged preview, choose one screen or **All compatible screens**. Widgets and other content stay in place.

- **Apply** clears any previous pin and keeps the theme until the next automatic change, or until you change it manually if rotation is off.
- **Pin** keeps the theme through subsequent rotations. For example, pin Bento Shift to Paseo while the other screens rotate. A flag (⚑) marks a pin.
- **Return to automatic** clears the override and pin. The screen follows rotation or its panel settings again.

The controller stores favorites, exclusions and assignments. The browser remembers card size, gallery view, sorting, widget, data source and pause state.

## Themes and layouts

Matrix Rain uses falling characters, Cyberpunk uses neon corners and Warhammer Gothic uses shields. Outrun and Deep Sea add landscapes. Blueprint and Lunar Station resemble instrument panels. Sakura and Game Pocket use light backgrounds, while Amber CRT adds an amber glow.

Orbital and Sonar use clockwise gauges. Hive Mind maps each row to a honeycomb cell. Night Shift uses building height, Pocket Garden uses flower height and Lava Lab uses liquid levels. Pit Lane emphasizes large digits. These themes support both global rotation and individual panel settings.

## Website uptime

Copy [monitoring.example.json](monitoring.example.json) to `runtime/data/monitoring.json` (or `data/monitoring.json` without Docker), enter up to five domains and labels, then restart the controller. Without this file, network checks are disabled. Use a bare domain in `domain`, with no scheme, path or query. Enable `jira` to check application state.

By default the server sends an HTTPS GET every minute, follows redirects and measures response time. Jira requires a successful `/status` response with `state=RUNNING`. One failure turns the indicator yellow, two consecutive failures turn it red. The first two successful checks after recovery may still appear yellow. Gray means no recent results. You can adjust the latency threshold, interval, timeout and expiry. The device shows up to 14 checks per site, newest at the right or bottom. The browser shows a daily summary.

## Paseo agents and host resources

The two plugins share poll results and settings for up to three hosts. Enter each collector's service address with port and no path, and the key without the `Bearer` prefix. Re-enter the key when changing the address. With Docker host networking, a local collector is reachable over loopback on port 47810. Use HTTPS or a protected network for remote collectors.

Paseo shows working agents in blue, questions in yellow, unread results in green and errors in red, in that order. Read left to right or top to bottom, top pair first in a 2×2 layout. Above ten agents, four colored counters replace individual blocks. `OFFLINE` means no fresh collector response. `PASEO OFF` means the collector responds but agent data is unavailable.

Resources rotate through hosts every 15 seconds in GIF mode. Automatic selection shows CPU, RAM, GPU and VRAM with a selected GPU, or CPU, RAM, SWAP and TEMP without one. To override this, enter four comma-separated metric names. `GTEMP` measures GPU temperature, `TEMP` CPU temperature and `SWAP` swap usage. The fifth metric, `DISK`, shows space **used** on the root partition or first configured filesystem. It turns red at 90%. Temperatures use degrees; other metrics use percentages. A dash means no reading.

### Register a collector

Use the host IDs in the panel settings (`node1`, `node2`, `node3` on a fresh install). From the collector directory run:

```sh
node /path/to/register-collector.cjs HOST_ID COLLECTOR_IP CONTROLLER_IP
```

The script reads `credentials/api-token`, validates the ID and metrics, registers the host via REST and checks the counters. Use a trusted network because HTTP transmits the key in plain text.

## Google Calendar

### Combine ICS feeds

Under **ICS calendars**, choose **Add calendar**, give it a name and paste its private HTTPS or webcal URL. In Google Calendar, open the individual calendar's settings and look under **Integrate calendar → Secret address in iCal format**. Add the other feeds and save. ICS needs no Google Cloud sign-in.

Enabled feeds and selected OAuth calendars contribute to one eight-day schedule. Entries with the same UID and original start time are merged regardless of subscription order. Choose **Refresh data** to check the result. If one feed fails, its last successful schedule remains available for up to ten minutes while the others update independently.

Use the checkbox to disable a feed without deleting it. Enter a replacement URL to change it, or choose **Remove** and save to delete it. Private URLs grant access to events. Use HTTPS or a trusted network. The controller stores URLs locally and does not send them back to the browser. Use direct external HTTPS endpoints; redirects are not followed.

### Optional Google OAuth setup

1. Enable the Calendar API in Google Cloud, create a **Web application** OAuth client and authorize your account. Check refresh-token expiry if the app remains in testing mode.
2. Register the exact redirect URI, such as `https://your-domain.example/api/calendar/callback`. Google also allows `http://localhost:47802/api/calendar/callback` for local use. For HTTP, use a trusted network.
3. Enter the client ID, client secret and redirect URI in the Google Calendar panel. Click **Connect Google**. Access is read-only for calendar lists and events.
4. From another computer, choose **Sign in to Google in a new tab** and grant access. If localhost fails to load, copy the full redirected URL, paste it into **Address after sign-in** and click **Finish connecting**. It is single-use, expires after ten minutes and should stay private. With direct HTTPS callbacks, reopen the panel instead.
5. Select calendars and save. The primary calendar is selected by default. Choose an IANA time zone and optionally include all-day events.

The controller checks calendars every three minutes, expands recurring events over eight days, merges matching iCal IDs and start times, and skips canceled or declined events. Between meetings it shows a countdown to the next meeting today or the clock and next date. **Disconnect account** removes the local refresh token. You can also revoke access in Google.

## GitHub

Provide a token with read access to the relevant repositories and any required organization approvals. Only data visible to the token counts. By default the widget counts PRs you created and your PRs merged by anyone. Filter by owner, repository or author. Use `merged-by` to filter by the people who merged PRs. Restrict all-author totals to specific owners or repositories.

Today starts at local midnight. Compare it with the same portion of yesterday or all of yesterday. The rolling week covers the last 168 hours at collection time and compares them with the preceding 168 hours. A white marker shows the previous value. Colors indicate a rise, decline or tie. A green dot means fresh data; yellow warns of stale or missing data. Incomplete responses and API failures flag the last snapshot rather than replacing it with zeros. Readings older than 45 minutes are flagged.

### Host-side GitHub summary on Linux

Without a plugin token, update `runtime/data/github-counts.json` on the host using `scripts/github-counts.cjs`. UI filters apply only to direct connections. To keep the token outside the container, set `GH_TOKEN` in the user's login shell and run `sh scripts/github-timer.sh` from the project root. The timer collects your PRs across accessible personal and organization repositories every ten minutes, including merges by others. The service's `TZ` defaults to `Europe/Moscow` and affects day boundaries only.

- Check: `systemctl --user status timesgate-github.timer`
- Disable: `systemctl --user disable --now timesgate-github.timer`

## Deployment and testing

For Docker, check that `runtime/plugins` contains all five dashboard plugins from this release. `scripts/compose-start.sh` copies missing plugins but preserves existing ones. Compare files before updating. Shared modules in `dashboard/` and the UI in `public/dashboard.css` and `public/dashboard.js` ship in the image.

Keep the data directory private. Keys and OAuth refresh tokens are stored in files with mode `0600`. Meeting titles appear on the device and in network-accessible previews. Keep the controller on a trusted LAN.

On Linux, run `TG_THEME_DIR="$(mktemp -d)" node --test test/dashboard.test.js` to test without hardware or the installed theme registry. `npm test` covers OAuth, gallery timing, alert priority and restoration after GIFs using virtual clocks. With Chrome and `puppeteer-core`, run `node scripts/calendar-browser-test.cjs` from the project root. Set `CHROME_BIN` if needed. The test uses a temporary directory, mocks Google responses and checks persistence of two calendar selections.

See also [Gallery sync and random screensavers](gallery.md#sync-and-random-screensavers).

## HW402 output: direct JPEG upload

In Compose, `TG_DASHBOARD_JPEG31=1` sends all five dashboards through the shared queue on HW402 devices with a known `DeviceId`. To revert, set `TG_DASHBOARD_JPEG31=0` and run `docker compose up -d app`. Browser `/preview.gif` and media gallery files follow separate paths. The screen thumbnail shows the first JPEG frame of the last transfer.

| Renderer | One page |
| --- | --- |
| Static and phased themes | One static JPEG via `Draw/SendHttpGif`; moving phases retain their period |
| Ten original Motion scenes | 12 seconds, up to 125 frames at 96 ms |
| Kinetic, packages, hybrid Canvas and atlases | 5 seconds, targeting 125 frames at 40 ms |
| Python V3 | Same 5-second loop, RGB from `v3/controller.py` through `dashboard/v3.js` |

`dashboard/jpeg.js` encodes only the selected page at send time. It starts at JPEG quality 70, drops to 50 above the conservative 600 KiB client budget, then evenly samples fewer frames and adjusts their delay if needed. `pixel-upload.js` builds a type 31 multipart `Draw/PixelLocalHttp` request. `device-transport.js` queues one POST to `/upload` alongside other commands. The `command.end` log includes `frames`, `delayMs`, `quality`, `jpegBytes` and `accepted`.

Each dashboard advances independently after an accepted send. One resource page represents a host; GitHub alternates day and week. Both default to ten seconds before rendering again. Saved intervals take precedence. Actual timing includes the minimum send interval, queue, render and HTTP time. Other pages do not invalidate the current page's cache key. Polling is independent of clip length. If the controller stops, the last local loop keeps playing but pages stop rotating.

## Animation and GIF previews

Orbital, Night Shift, Lava Lab, Sonar, Outrun, Deep Sea, Matrix Rain, Pocket Garden, Sakura and Warhammer Gothic animate all five widgets. Lava Lab bubbles more under load. Sonar replaces dots with status counters for large agent counts.

| Widget | Examples |
| --- | --- |
| Uptime | Foghorn lighthouse |
| Paseo | Bento Shift cats, Lift Off rockets, Spin Cycle laundry |
| Calendar | Breach whale, Regalia peacock, Alpine Post cable car |
| Resources | Bellows, Slipware pottery, Newton pendulums, Votive candles |
| GitHub | Bascules bridge, Maki Express sushi, Paper Twins cranes |

In Bento Shift, each host's name determines its cat's size and color, independently of row order. A working cat writes with a pencil. A question makes it wave, continuing to write with the other paw if work remains. It sleeps after work even with unread results, holds its head on an idle error, and leaves an empty chair and host status when data is missing.

Lift Off rockets launch, wait with a question in the window or rest on the pad. Spin Cycle drums turn, rock while waiting or show folded laundry. In these scenes questions take priority over work, then errors. All four counters remain visible when data is available.

### Timing and delivery

New scenes loop in five seconds and the ten original scenes in twelve. Phase follows elapsed GIF time independently of page duration. Bellows repeats three times in a 15-second page, so three hosts take 45 seconds. FPS does not affect polling or minimum send intervals.

V1–V3 use `dashboard/timeline.js`: 165 frames per five seconds at 33 FPS. Rounding frame boundaries to centiseconds yields 30 and 40 ms delays without accumulated drift. The controller builds a shared palette, starts each page with a full frame and caches repeated changes. File size and frame count do not reduce frame rate or palette quality. Rotations of 3×15 and 2×20 seconds contain 1,485 and 1,320 frames respectively.

`Device/PlayGif` tells the device to download the GIF. `TG_GIF_TIMEOUT_MS` defaults to 60 seconds for HTTP delivery confirmation. The `downloaded` log reports server response status, duration and size including headers. It cannot measure on-device decoding or loading time. Hardware decoder limits are unknown.

### Screen updates in GIF mode

- Without effects, uptime uses one JPEG. Monitoring continues without resending while all 14 segments per row stay green and statuses are unchanged. After a failure the history advances with each check.
- Paseo updates on visible counter or availability changes. Snapshot time and resource readings are excluded from the image key.
- One host without effects uses a static JPEG. Changes of up to three points accumulate for up to a minute unless critical status changes. Multiple HW402 hosts share one GIF. New readings replace it after the full cycle, normally 45 seconds for three hosts.
- GitHub changes pages inside the GIF every 20 seconds without a network command. Counter, freshness, interval or theme changes trigger a new send.
- The resource URL must be reachable from the device. Restarting, reassigning or returning from a screensaver may resend content.

## Edge lighting

Theme-based edge lighting is on by default. The controller picks one steady color per device at startup, when saving a global theme and at midnight rotation. Applying or pinning a gallery theme takes screen colors into account. The preview shows the RGB code; physical LEDs may differ.

The controller reads `Channel/GetRGBInfo`, preserves brightness and other zones, then sets steady edge effect 4 using `Channel/SetRGBInfo`. Manual colors last until the next global theme or restart. Temporary alerts restore the previous color. Disabling theme lighting leaves the last color in place for manual control under **Ambient light**.

## Random screen themes

Under **Screens**, enable **Random screen themes**, set a shared interval of 1–1,440 minutes and save. Enabling picks the first set immediately. Changing the interval reschedules the next change without replacing the current set. Previews show confirmed themes, edge color and the next change in browser time.

With a shared pool, each position cycles through every allowed theme in random order. With individual exclusions the controller maximizes variety and minimizes repeats. Fewer than five themes may require duplicates. Leave at least one choice for each unpinned screen. Choices survive restarts; missed rotations collapse into one. Assignments, widget settings and the Gallery schedule are preserved.

The server selects themes together but the device receives commands sequentially. Urgent panels retain their theme until the alert clears. Screensavers return to the current theme. Resource and GitHub cycles can delay changes until playback finishes.

With theme lighting enabled, the controller picks an accent from the largest cluster of similar colors. Random mode suspends daily rotation and individual widget themes. Disabling it restores saved settings and resumes daily changes at the next midnight if enabled.

See [Install and update theme packages](theme-packages.md).
