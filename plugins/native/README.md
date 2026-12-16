# Composition editor and shared HTTP sources

This built-in plugin uses the controller's server, SDK, settings store and device queue. Compositions use the native `Draw/SendHttpItemList` format.

1. Choose any decoded GIF from the library or upload an image or GIF in the editor. Static images become GIFs. Animations retain their frames and timing.
2. Add text, a clock, a date or an HTTP metric. Select an item in the list or preview to edit its content, appearance and position. Drag with a mouse or touch, or use the arrow keys. Hold Shift for eight-pixel steps.
3. For a metric, select a shared source or create one from the item properties. Saving a new source assigns it automatically. Set the URL, JSON response field and `{value}` format separately. Enter headers and query parameters as key/value rows. Secrets stay on the server.
4. Name the composition and click **Save**. Names can include Cyrillic characters. Select screen 1–5 and click **Show on screen** to send it. Saving alone sends no device commands.
5. Open **Import, export and JSON** to copy, delete, import native JSON, export or create a portable bundle with a local background. **Save a copy** creates a separate saved composition immediately.

Edits update the preview; changing sources refreshes metric values. Browser text is approximate. The device uses the original Divoom font ID. GIF backgrounds animate locally in the preview.

## Updates and portability

With no text items, the controller uses `Device/PlayGif` because `Draw/SendHttpItemList` requires an item. The saved native document has an empty `ItemList` and represents a background, not a directly sendable item list. Adding items restores `Draw/SendHttpItemList`. Empty partial updates are rejected.

Incremental changes send modified `TextId` values with `NewFlag: 0`. Deletions and background changes require full replacement. The device fetches metric values itself over HTTP, so changing a value does not resend the composition.

The source interval uses seconds in the UI and milliseconds in the SDK/JSON (minimum 1000). Each item's `update_time` is a separate device polling interval in seconds. Server polling continues with the browser closed, shares identical requests and waits at least ten seconds after failures.

Bundles contain local GIF bytes. Import restores the background using the new `TG_RESOURCE_BASE_URL` and preserves external URLs. Reconfigure shared sources on the destination server: bundles exclude their settings and secrets.

Plugins can read formatted values from the shared cache with `await tg.sources.value('source-id')`. Existing `render()`, `poll`, Canvas, frames and `tg.update()` remain available.
