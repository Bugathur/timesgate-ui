# Docker deployment and Hardware 402

This fork preserves [TimesGate Controller](https://github.com/imapping/timesgate-controller), its MIT licence, Node backend, plugin host and Skia Canvas rendering. No browser runtime is required.

Run `sh scripts/compose-start.sh` from the repository root after setting up `.env`. The script copies missing built-in plugins into `runtime/plugins` and preserves installed plugins and edits. To update a built-in, copy its directory explicitly after reviewing local changes. Back up `runtime/data` (including engine state), `runtime/plugins`, `runtime/themes`, `runtime/uploads` and `.env` privately. Native dependencies are installed in the image. The container has a health check and restart policy.

Set `.env` before starting:

```
TG_BIND_ADDRESS=YOUR_SERVER_LAN_IP
TG_RESOURCE_BASE_URL=http://YOUR_SERVER_LAN_IP:47802
TG_DEVICE_ENABLED=0
TG_DEVICE_GAP_MS=1000
```

Keep device output disabled during setup. Bind only to a trusted private LAN address: all private LAN clients may administer the application. When ready, set `TG_DEVICE_ENABLED=1` and run `docker compose up -d`.

`TG_RESOURCE_BASE_URL` must be reachable by the device itself over HTTP; avoid local DNS names, localhost, Docker IPs and container names. Uploaded GIF links use this base. Native metric endpoints are `/api/native/value?id=SOURCE_ID` and return only `DispData`; upstream credentials remain in server settings.

## Transport

The controller sends one request at a time per device, with a minimum gap of 1000 ms. After a network failure it discards pending commands and checks the connection after 5, 10, 20, 30 and then every 60 seconds. Once connected, it refreshes automatic screens before updating the lighting. Use a DHCP reservation to keep the device address stable.

Open **Device → Device output** to check connection status, retry immediately or pause output. A manual pause survives restarts. Select **Resume** to continue.

## Independent screens

Plugin controls contain five screen checkboxes. Apply screens assigns exactly the checked slots and releases this plugin’s previously owned unchecked slots; another plugin can own the remaining slots. Unchecking all slots and applying removes this plugin’s assignments. SDK additive assignment behavior is retained unless replace is explicitly requested. Sending native content or a clock to one slot releases only that slot. Existing five-screen layouts retain their tile coordinates and panorama offsets. A plugin returning a single job at screen 0 is replicated to its selected slots. Plugin settings remain shared across those slots, as in the original SDK.

The native plugin stores documents in the original Divoom format, supports JSON import/export, editable properties, approximate previews and GIF upload. Native firmware fonts are not browser fonts: previews are approximate. Use NewFlag 0 to update selected TextIds without a background. Initial setup should use NewFlag 1 with a reachable background GIF. Device polling of type 23 values does not cause composition resends.

HTTP source fields: url, method, headers, query, dotted JSON path, interval (milliseconds), and format (`{value}`). Concurrent requests for a source are shared and cached across screens. GET `/value` returns no configuration or headers. Configure/test sources from the local network. Configured sources are refreshed by an independent server timer and shared with device requests and plugins. The source interval controls acquisition; native update_time controls device HTTP polling; plugin render/send intervals are separate. Failed automatic acquisitions back off for at least ten seconds.

## Gallery and media

See [Divoom Gallery](gallery.md) for servoom dependencies, library persistence, account connection, media SDK and resource reuse.

## Set up a composition and assign panels

Open **Content → Divoom library and catalog**, upload a file or browse the catalog, then choose **Use as background** to open the composition editor. Uploaded images and GIFs appear immediately. Any decoded GIF, including clock face artwork, can serve as a background. Text baked into the image remains part of it.

The editor shows items and the background on the left, a live preview in the center and selected item properties on the right. Drag text or use the arrow keys (Shift moves eight pixels). Choosing an HTTP source loads its value. Native fonts may look different on the device.

Under **What to display → HTTP metric**, choose an existing source or create one from the item. Saving a new source assigns it automatically. Set the API URL, response field, interval in seconds and `{value}` format. Enter headers and parameters on separate rows. Advanced settings include the request method and body. IDs are generated automatically; composition and source names support Cyrillic.

**Save** stores the composition on the server. **Show on screen** sends it only to the selected screen. Expand the import and export section to copy a composition or access native JSON. Remove all items to show just the background.

In the plugin panel, select screens and click **Assign and update**. A new plugin selects one screen by default. Preview it in the panel. Advanced options include one-time display, send and redraw intervals and automatic updates. Updates continue after the page closes.

Set the LAN resource address under **Device → Resource address for the device**. The setting persists in `data/resource-settings.json` and overrides `TG_RESOURCE_BASE_URL`. It applies to new assignments. Existing absolute URLs in saved compositions are not rewritten.

### Times Gate 2 native text IDs and explicit apply

The native editor allocates IDs 2–39 (38 items). Saved compositions and drafts are
migrated locally on plugin initialization, without sending to the device. Full JSON
and bundle imports remap 0/1 to unused IDs while preserving all already valid IDs.
Duplicate IDs or more than 38 elements are rejected rather than overwritten.
Partial documents with 0/1 are rejected because a standalone patch cannot safely
infer the full document's mapping; import a full NewFlag 1 document instead.

Explicit POST /api/native/apply now always sends a complete NewFlag 1 document
when that full document is supplied, even if it matches the last send. Callers may
opt into the existing diff optimization with incremental:true; explicit NewFlag 0
patches with compatible IDs remain supported. Patches retain other elements and
the background in the controller's preview. Device-side polling of DispData values
does not resubmit the composition. Raw device commands and Hardware 400 transport
are unchanged.

## Editor and content picker

Choose graphics from the local library, Divoom catalog, a file upload or an HTTP/HTTPS URL. All four routes return the asset to the current item. Selecting or canceling keeps the current section open and sends no device commands. The animation plugin uses the same picker for all three states.

Undo and redo cover moves and deletions within the open composition. Save sources separately from compositions. A source created from an item or plugin is assigned back to it when saved. Test an HTTP request to select a response field and preview its formatted value. Editing the request clears the old sample. Authentication settings stay on the server.

### Fonts and previews

The font catalog and source files are cached in `data/fonts` on persistent storage. Previews use original Divoom bitmap matrices. Servoom decodes the graphics containers. The matrix format was checked against the official [Divoom timesgate_dail_tool](https://github.com/DivoomDevelop/timesgate_dail_tool).

The editor and five home tiles share a text renderer. The font picker previews your text and blocks confirmation if glyphs or files are missing. Animated fonts show a labeled first frame. Browser scrolling illustrates direction and placement, not firmware speed. Device-only values such as weather are not replaced with the field type name.

### Navigation and saved scenes

The browser Back button returns to the previous section. Status polling preserves the selected screen's controls and focus. Choosing a plugin for a screen is separate from plugin administration. Opening the clock catalog from a single screen starts with single-screen options.

Custom scenes capture restorable assignments across all five screens, including native compositions, library assets, clock faces and plugins. Before saving, review the list for screens that cannot be restored, such as a raw send without its original asset. Scenes are saved in the browser. Time and temperature formats appear only when the device response includes the corresponding fields.
