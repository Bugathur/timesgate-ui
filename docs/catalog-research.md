# Divoom catalogs: observed contracts and implemented resource reuse

Checked against real cloud responses on 2026-12-10 and 2026-12-11. Public response samples are under `research/`; original artwork bytes are kept only in the local media storage, not committed to this repository.

| Operation | Evidence and application behavior |
| --- | --- |
| `Channel/GetDialType` | Returns categories; reused by Clock faces. |
| `Channel/GetDialList` | Returns names, ClockIds and pagination. The inspected page has no direct preview URLs. Installation by ID remains available. |
| `Channel/Get5LcdClockListForCommon` | Returns whole-device IDs, titles and descriptions; reused by Clock faces. |
| `Channel/Get5LcdInfoV2` | Returns assigned presets and actual `ClockImagePixelId` paths. Those paths are decoded for real previews and can be imported from Clock faces or Gallery. |
| `Device/GetClockInfoV3` | Anonymous request with the selected DeviceId, Hardware 402, DeviceType LCD and ClockId returns the full clock record. Actual AppImageUrl/DeviceImageUrl references are resolved and decoded through servoom for catalog previews. Raw Divoom JSON can be downloaded from the card. |
| `Device/GetTimeDialFontList` | Empty for the inspected request without DeviceId; populated with the selected real DeviceId. Real IDs, dimensions, charset and firmware file links are used in the editor. A font-4 binary downloaded successfully. |
| `GetCategoryFileListV2` | Anonymous listings of 128×128 static/animated artwork work. The Gallery sends the real size bitmask (16), FileType 2/3/5 and Version 19, with category, sort and pagination. |
| `SearchGalleryV3` | Actual anonymous search for space at 128×128 returned 99 records in the first 100-record request. Small offset requests incorrectly returned empty despite subsequent records being present in that first block. The application caches the supported first block and paginates it locally; beyond that block it retains normal cloud offset requests without inventing a total. Static/latest and animated/popular category requests also returned real records. No login is imposed for these operations. |
| CDN `https://f.divoom-gz.com/<FileId>` | Anonymous original-file downloads work. servoom decodes them locally; no cloud request is needed for subsequent library reuse. |
| `Channel/StoreClockGetClassify`, `Channel/StoreClockGetList` | Require an account token and a bound device according to servoom. Unauthenticated live requests using the real DeviceId returned token mismatch (11), not evidence that editable source descriptions are absent. Optional account connection and calls with the selected DeviceId are implemented in Gallery. |
| Official `dial.divoom-gz.com/dial.php/index.html` editor | Its current response is `TEMPORARILY CLOSED!`; it cannot presently provide additional browser-editor contracts. |

## Binary files are decoded, not rejected for lacking GIF signatures

The servoom library at revision `4b24be6d184d23ecf07d1f3f7b90d883f1e43003` is vendored unmodified with its licence. Its existing decoders support artwork formats including 17, 26 and 31, and layered formats 29, 39 and 40. Standard PNG/GIF/WebP exports and per-frame images are produced without a replacement renderer.

Four actual ClockImagePixelId files (ClockIds 182, 108, 240 and 196) all decoded as format 17, 64×64, one frame. Their import is available. The weather example visibly contains time/date/temperature/forecast pixels, so it is classified as rendered clock graphics, not a clean background or an editable native item list. This distinction does not prevent graphical reuse.

Visual inspection of all four decoded samples:

| ClockId | Binary format / decoded frames | Actual graphic content |
| --- | --- | --- |
| 182 | 17 (`0x11`), 64×64, one frame | Weather/clock image with time, date, temperatures and forecast already painted into pixels. |
| 108 | 17 (`0x11`), 64×64, one frame | Collage of coloured tiles, pixel graphics and text; flattened raster content. |
| 240 | 17 (`0x11`), 64×64, one frame | Calendar/weather/clock image including MAY, date digits, time and weather icons. |
| 196 | 17 (`0x11`), 64×64, one frame | Apple/stock/currency dashboard with numbers, labels and ticker icons already painted into pixels. |

These are static rendered graphics, not layer/item descriptions or clean GIF backgrounds. Their role as the complete original runtime artwork versus a catalog preview cannot be inferred merely from successful decoding. The decoder's single-frame delay metadata is not the lifetime of a static display.

Real 128×128 static and animated gallery resources decoded as format 26. Real layered sources decoded as format 39, including multi-frame examples. Formats 31 and 40 are handled by the existing servoom code; they have not yet appeared in the limited live sample fetched during this integration. Do not report those as live-verified solely because the library supports them.

## Full clock records and editable layouts

The earlier conclusion based only on summary lists was incomplete. On 2026-12-11, real anonymous `Device/GetClockInfoV3` requests returned `AppImageUrl`, `DeviceImageUrl`, `ItemList`, `ItemList2`, `ItemIdList` and `AppList` depending on the clock. Clock 182 contains positions, font IDs, colours, image references and `disp` element records. Clock 7 includes application/source configuration in AppList. Raw descriptions are downloadable in Clock faces; no account is required for the inspected records.

Clock 7's AppImageUrl decoded as format 26, 128×128, one frame: a rendered BTC dashboard. Clock 182's AppImageUrl decoded as format 17, 64×64, one frame: rendered weather/time graphics. These are actual binary previews, not fabricated images or clean backgrounds. Clock catalog thumbnails load lazily, use a persistent media cache and can be imported into the existing library. Cloud download timeouts are reported as unavailable downloads, separately from unsupported formats.

The returned `disp`/ItemList and AppList schema differs from `Draw/SendHttpItemList` type 22/23. Downloading this JSON does not yet convert it into an editable native composition. A verified conversion remains unimplemented; the UI does not claim that a flattened preview is a full editable clock.

## Remaining editable import work

A composited binary graphic does not recover TextIds, font choices or external metric URLs. The V3 schema needs verified conversion, and authenticated bound-device store responses still need inspection with a connected account before claiming import of a published layout as editable `Draw/SendHttpItemList`. The UI does not manufacture such a layout. User-supplied native JSON and portable composition bundles are supported independently.

References:
- https://github.com/fabkury/servoom/blob/main/FILE_FORMATS.md
- https://github.com/fabkury/servoom/blob/main/CLOUD_API.md
- https://github.com/fabkury/servoom/blob/main/python/README.md
- https://docin.divoom-gz.com/web/#/5/114
- https://docin.divoom-gz.com/web/#/5/118
- https://github.com/DivoomDevelop/mcp-divoom-lan/blob/main/resources/timegate/guide.md

## Five-screen collections: the unversioned record is essential (2026-12-11)

The official `DivoomDevelop/timesgate_dail_tool` server uses **Device/GetClockInfo**,
with ClockId, LcdIndex, LcdIndependence and IsAppCommand. A live anonymous query for
our DeviceId and ClockId 703 returned fields absent from GetClockInfoV3:

- NameEn: Brilliant Xamas; ClockSubList: **704, 705, 809, 708, 709**, in screen order.
- ReviewImageUrl: a real **1450×266 WebP panorama**, containing all five screens.
- Each child query returns its own ItemList and graphic references. Children
  704/705/708/709 use native digit elements 59/60/61/62 and the same ten-frame
  128×128 format-26 digit sheet. Those are digit sprites, not an animation whose
  frame index proves the current time. Child 809 contains the central background,
  native countdown/weather elements and a separate ten-frame 64×64 icon resource.
- The earlier AppImageUrl preview is one 128×128 digit image. It was never proof
  that the full collection has only one available image.

The catalog now prioritizes ReviewImageUrl, preserves ClockSubList, reuses servoom
and accepts bounded panoramic media. Previously rejected wide previews are decoded
again from their retained original, without another download. V3 remains a fallback
for older records. The screen dashboard also displays this real collection preview
from a cloud read, explicitly separate from the controller's saved assignments.

### Current display versus configuration

Live Channel/GetClockInfo on this 402 returned ClockId 182, LcdIndex 0 and Brightness
100, both without slot parameters and with the cloud preset id 1007519. It did not
return the active whole/independent mode. The cloud Get5LcdInfoV2 returned ClockId
703 **and ChannelType 1** (independent mode), together with preset clock IDs
182/108/57/240/196. Neither the stored whole-clock ID nor the preset list proves
what is actually being scanned out. Cloud state can miss local-API changes.

The panorama contains example digits/weather/countdown, **not live pixels from the
device**. No five cloned thumbnails, simulated live values or controller-history
entries are presented as verified readback. A reliable 402 active-mode/snapshot
read remains unresolved. After explicit user approval, exactly one Channel/GetIndex query was sent through
the shared queue. It returned ReturnCode 0 and identity fields, but **no SelectIndex,
ChannelType or current-clock data** (ack-only). The queue remained running. The
initial automatic approval rejection was therefore resolved by explicit permission,
not bypassed. No display writes or
repeat visual acceptance tests were performed during this investigation.

Additional primary sources:
- https://github.com/DivoomDevelop/timesgate_dail_tool/blob/main/server.mjs
- https://github.com/DivoomDevelop/divoom-wifi-python/blob/main/docs/LAN_CHECKS.md

The Python SDK explicitly records that 402 GetAllConf can acknowledge without
returning configuration; its successful HTTP/ReturnCode does not establish readback.
