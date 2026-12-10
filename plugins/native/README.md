# Native compositions and shared HTTP sources

Uses TimesGate Controller's existing plugin host, settings storage, panel API and device transport. Native documents use Divoom's `Draw/SendHttpItemList` schema without translating to another plugin format.

1. Select the device. Load a saved composition or import native JSON.
2. Select/upload a background (PNG/JPEG becomes a static GIF; animated GIFs stay animated).
3. Add elements, edit native properties and select firmware font IDs. Clicking the preview places the selected region; browser text is approximate, not a firmware font preview.
4. Configure shared HTTP sources, test their extraction, and choose one for a type 23 element. Its update_time is the device polling interval in seconds; source interval is the independent server polling/cache interval in milliseconds (minimum one second). Polling continues with the browser closed; failures back off for at least ten seconds. One upstream response is shared between source definitions with identical request options.
5. Save, then send. Change LcdIndex and save under another name to copy to another screen.

When a previously applied full document changes only existing/added elements, unchanged background and items are omitted and NewFlag 0 is used. Removing an element or changing the background requires a full replacement. Explicit native NewFlag 0 imports are also accepted. Changing source values never triggers a composition send.

Export JSON preserves native fields and URLs. Export with background embeds locally uploaded GIF bytes in a portable JSON envelope; importing that bundle restores the asset and rewrites its URL using TG_RESOURCE_BASE_URL. External backgrounds retain their original URLs; shared source configuration and credentials are intentionally not included in the bundle and must be configured on the destination server.

Other server plugins can use `await tg.sources.value('source-id')` to reuse the same cached source. This returns formatted text. The built-in native plugin must be enabled. Existing render(), poll, Canvas, frame and tg.update() APIs remain available.

The inspected clock-face responses do not include editable item lists. Four retrieved ClockImagePixelId files decode through servoom as format-17 static 64×64 graphics, including baked clock/weather elements; they can be imported from Clock faces into the shared library. These samples do not establish that all clock resources have the same content. See docs/catalog-research.md.
