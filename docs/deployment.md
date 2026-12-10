# Docker deployment and Hardware 402

This fork preserves [TimesGate Controller](https://github.com/imapping/timesgate-controller), its MIT licence, Node backend, plugin host and Skia Canvas rendering. No browser runtime is required.

Run `scripts/compose-start.sh`. The script seeds missing built-in plugin directories into `runtime/plugins`; installed plugins and edits are preserved. To update a built-in, copy its directory explicitly after reviewing local changes. Persistent directories are `runtime/data` (including engine state), `runtime/plugins`, and `runtime/uploads`. Back up all three. Native dependencies are installed in the image. The container has a health check and restart policy.

Set `.env` before starting:

```
TG_BIND_ADDRESS=YOUR_SERVER_LAN_IP
TG_RESOURCE_BASE_URL=http://YOUR_SERVER_LAN_IP:47802
TG_DEVICE_ENABLED=0
TG_DEVICE_GAP_MS=1000
```

Keep device output disabled during setup. Configure the existing Traefik file provider using `docs/traefik.yaml`, replacing the backend IP for your host. Bind only to a private LAN address. Do not expose this service publicly. All private LAN clients may administer the application, as requested by the deployment owner. Only configured loopback proxies may supply forwarded client addresses; direct clients cannot spoof their source with forwarded headers. Existing plugins receive the LAN access decision through their original `local` flag.

`TG_RESOURCE_BASE_URL` must be reachable by the device itself over HTTP; avoid local DNS names, localhost, Docker IPs and container names. Uploaded GIF links use this base. Native metric endpoints are `/api/native/value?id=SOURCE_ID` and return only `DispData`; upstream credentials remain in server settings.

## Transport

Every `Unit.rawSend()` uses a shared lane keyed by physical IP. Requests are sequential; the default gap is 1000 ms after completion. A queue admits at most 16 operations. Timeouts default to 10 seconds. Errors pause the lane and reject pending work; there are no automatic retries. Resume explicitly from the UI after checking the device. Pause interrupts a multi-frame upload after its current request. Engine and browser animation uploads occupy a single lane operation, so frames from two engine uploads cannot interleave. Hardware 402 command lists are sent as individual requests. Hardware 400 retains its endpoint and batch support. Acceptance is not evidence that pixels changed.

## Independent screens

Plugin controls contain five screen checkboxes. Apply screens assigns exactly the checked slots and releases this plugin’s previously owned unchecked slots; another plugin can own the remaining slots. Unchecking all slots and applying removes this plugin’s assignments. SDK additive assignment behavior is retained unless replace is explicitly requested. Sending native content or a clock to one slot releases only that slot. Existing five-screen layouts retain their tile coordinates and panorama offsets. A plugin returning a single job at screen 0 is replicated to its selected slots. Plugin settings remain shared across those slots, as in the original SDK.

The native plugin stores documents in the original Divoom format, supports JSON import/export, editable properties, approximate previews and GIF upload. Native firmware fonts are not browser fonts: previews are approximate. Use NewFlag 0 to update selected TextIds without a background. Initial setup should use NewFlag 1 with a reachable background GIF. Device polling of type 23 values does not cause composition resends.

HTTP source fields: url, method, headers, query, dotted JSON path, interval (milliseconds), and format (`{value}`). Concurrent requests for a source are shared and cached across screens. GET `/value` returns no configuration or headers. Configure/test sources from the local network. Configured sources are refreshed by an independent server timer and shared with device requests and plugins. The source interval controls acquisition; native update_time controls device HTTP polling; plugin render/send intervals are separate. Failed automatic acquisitions back off for at least ten seconds.

## Gallery and media

See [Divoom Gallery](gallery.md) for servoom dependencies, library persistence, account connection, media SDK and resource reuse.

## Validation status

Mock transport, shared HTTP source and engine assignment checks exist under `test/`; run `npm test`. Do not infer physical validation from these tests. Physical display, autonomous metric refresh, mixed native/plugin modes and long-term stability require staged verification.

## Physical checks completed in this session

Hardware 402, without LocalToken: device state read; brightness changed from 88 to 87, read back as 87, restored to 88 and read back again. The owner visually confirmed a static image on screen 1, a two-frame autonomous animation on screen 1, and restoration of the original ClockId 182, with other screens preserved. The owner also confirmed Hello on screens 1 and 3 alongside Claude on screen 2, preserving screens 4 and 5. Subsequent physical testing was stopped at the owner's request; test automatic assignments were removed.

Native composition rendering, both independent device HTTP refreshes, native partial updates, direct URL GIF playback and long-duration stability are implemented paths but were not physically verified in this session. No stress test was performed. Do not equate transport acknowledgements with those checks.

The app is deployed with no active test assignments. Device output can be paused/resumed from the top of the UI; errors pause output until explicit resume. Existing content remains on the hardware until the user assigns new content.

Web UI navigation is grouped in the header: Screens, Content, Plugins, Device,
and Settings. The section selector opens one panel at a time; section search
also finds installed plugins. Target-screen buttons and the output pause controls
remain available in the header. Switching panels does not stop server plugins.

Pausing output invalidates the device queue, including remaining frames of an in-progress animation upload. Resume accepts fresh commands and requests the latest state of assigned automatic plugins; it never replays requests queued before the pause. Hardware 402 batch envelopes, including nested CommandList values, are executed as individual commands in the same lane.
