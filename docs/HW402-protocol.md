# Times Gate HW402 — Divoom Android 3.8.50 protocol notes

Source: `com.divoom.Divoom` APK from APKPure, SHA-256 `a38e0d7418126352c7f884bae1cd78da05abf136511e1cd3ff149693ddaa5e88`. Obfuscated class names refer to JADX 1.5.3. These are observations from one app version, not a manufacturer specification. HW402 is a hardware revision; the firmware version is unknown.

## Choosing a command

The device has five 128×128 screens. **Observed** means a person confirmed the image on HW402. **Response** means an API response without confirmed visual output. **Controller** means an example from `timesgate-ui` without a separate hardware test. **APK** means the Android app can construct the packet but firmware support is unconfirmed.

| Goal | Method | Evidence |
| --- | --- | --- |
| Custom fonts, charts or long loops | `Device/PlayGif` with a GIF URL | Observed playback and stalls at Loading. Results vary by file. |
| Status, alert or short loop without a file server | `Draw/SendHttpGif`, one JPEG per request | Observed static and alternating frames. This is not a 33 FPS stream. |
| Multiple JPEGs in one request without a device GET | `/upload` + `Draw/PixelLocalHttp`, type 31 | Observed two-frame loops on screens 2–4. A 165-frame test triggered reconnection. |
| Original GIF bytes without a device GET | `/upload` + `Draw/PixelLocalHttp`, type 43 | HTTP 200, ReturnCode 0, but a rotating Loading indicator instead of playback. |
| Update values over a fixed background | `Draw/SendHttpItemList`, change `TextId` items or poll HTTP | Controller. Fonts and placement depend on firmware. |
| Built-in clock without server rendering | `Channel/SetClockSelectId` | Observed. May change all five screens. |
| Alert without replacing the image | `Channel/SetRGBInfo` | Controller. Lighting worked even during Loading. |
| Confirm rendering, read RAM or decoder logs, clear GIF cache | No confirmed command | HTTP success and `ReturnCode:0` do not confirm display. |

## Sending commands

Use the engine's `device-transport.js` queue. For example, on a backend `Unit`, call `await unit.rawSend({Command:'Channel/GetClockInfo'})`. Send sequentially, with at least one second between completion and the next command. Avoid running an independent sender alongside the controller. Multipart `/upload` requests need dedicated handling in the same queue. Ordinary `rawSend` serializes JSON and does not change endpoints.

HW402 uses `POST http://<device>:9000/divoom_api` with `Content-Type: application/json`, unlike older models using `:80/post`. Example with placeholder numbers: `{"Command":"Channel/GetClockInfo","DeviceId":123,"LocalToken":456}`. Android adds `DeviceId`; the local client reads `LocalToken` from settings. Most examples below omit identifiers.

The third screen from the left has index `2`. **Field names and types depend on the command.** `PlayGif` and `SendHttpGif` use `LcdArray:[0,0,1,0,0]`. Native compositions and clocks use `LcdIndex:2`. `PixelLocalHttp` uses `LcdIndex:[0,0,1,0,0]`. A `1` selects a panel. A mask does not guarantee that the other screens retain their shared mode.

## Display examples

### GIF by URL — observed

```json
{"Command":"Device/PlayGif","LcdArray":[0,0,1,0,0],"FileName":["http://server.lan:8080/preview.gif?v=7"]}
```

Use a URL the device can reach over the LAN, not localhost. `FileName` is an array even for one file. The device acknowledges the command before requesting the file. Keep that version available unchanged until delivery completes. The queue waits for confirmation for up to 60 seconds by default. Both short paths and query parameters worked. No size, frame-count or cumulative traffic limit was established. Even an 891-byte file at 1 FPS sometimes produced Loading while another screen continued its previous loop.

### Single JPEG or JPEG sequence — observed

```json
{"Command":"Draw/SendHttpGif","LcdArray":[0,0,1,0,0],"PicNum":2,"PicWidth":128,"PicOffset":0,"PicID":101,"PicSpeed":500,"PicData":"<base64 JPEG without the data: prefix>"}
```

For the second request change `PicOffset` to 1 and `PicData` to the second frame. Keep the remaining fields identical. `PicSpeed` is in milliseconds. Use `PicNum:1`, `PicOffset:0` for a static image. Replace 101 with the next engine-allocated ID from the device-wide counter. `Draw/ResetHttpGifId` synchronizes the counter; it is not a confirmed memory flush. The controller's 40-frame limit for this path is not a proven hardware limit. See `nextPicId` and the `packet` generator in `engine.js`.

### Background and data — controller

```json
{"Command":"Draw/SendHttpItemList","LcdIndex":2,"NewFlag":1,"BackgroudGif":"http://server.lan:8080/bg.gif","ItemList":[{"TextId":2,"type":22,"x":0,"y":48,"font":4,"TextWidth":128,"Textheight":20,"dir":0,"speed":100,"align":3,"color":"#ffffff","TextString":"CPU 42%"}]}
```

Keep the exact spellings `BackgroudGif` and `Textheight`. `NewFlag:1` replaces the composition. To change the reading to CPU 47%, send `NewFlag:0`, the same screen index and the complete changed item with the same `TextId`, omitting the background. Deleting an item or changing the background requires a full composition. An empty editor composition uses `PlayGif`.

For device polling, choose **HTTP metric** in the [native editor](../plugins/native/README.md), select a source and JSON field, set the `{value}` template and specify `update_time` in seconds. Source secrets remain on the server. See `plugins/native/public/panel.js` for JSON export.

### Controls and built-in modes

Each row is a separate example, not a sequence. Set commands change device state.

| Example | Effect and usage |
| --- | --- |
| `{"Command":"Channel/SetClockSelectId","ClockId":581,"LcdIndex":1}` | Built-in clock on screen two. All five changed in one test. Does not reliably reset `PlayGif`. |
| `{"Command":"Channel/Set5LcdWholeClockId","ClockId":123}` | Shared design. Replace 123 with an ID from the five-screen catalog in `public/scenes.js`. |
| `{"Command":"Channel/SetBrightness","Brightness":30}` | LCD brightness. The controller limits it to 0–100. |
| `{"Command":"Channel/OnOffScreen","OnOff":0}` | Turn displays off; 1 turns them on. This does not reboot the device. |
| `{"Command":"Channel/GetRGBInfo"}` | Read lighting. To change it use the complete `Channel/SetRGBInfo` profile in `engine.js`, including `SelectLightIndex`, `OnOff`, `Brightness`, `Color`, `ColorCycle` and effect parameters. Separate from LCD brightness. |
| `{"Command":"Tools/SetTimer","Minute":5,"Second":0,"Status":1}` | Start a five-minute timer. The controller stops it with three zeros. |
| `{"Command":"Tools/SetScoreBoard","RedScore":2,"BlueScore":1}` | Built-in scoreboard. The controller limits each value to 0–999. |

## Android routing

In `http/BaseParams.java:187` and `http/HttpCommand.java:686`, `postRx` does not imply local HTTP. `DeviceAndServerCmd` selects local HTTP, MQTT or a server based on connectivity and `forcePostServer`. `ForceDeviceHttp` separately lists `Photo/GetPhotoList` and `Photo/TestLocal`. `OkHttpUtils.postLocalDevice` posts JSON to `:9000/divoom_api` with the current device's `DeviceId` and `LocalToken`. Keep the token out of diagnostic logs.

- `Device/SetLog`: `AboutTestFragment.R2` sends `Flag`. It is not listed as a local command. Firmware log retrieval is unconfirmed.
- `Channel/Get5LcdInfoV2`: `WifiChannelLcdModel`, `BaseChannelRequest` (`ClockId`, `Language`, `LcdIndependence`, `LcdIndex`, `PageIndex`, `ParentClockId`, `ParentItemId`). Responses include `ChannelType`, `ClockId`, `LcdIndependence` and a screen list. Like `Device/GetUpdateInfo` and `Device/GetFileVersion`, it is absent from the local HTTP list.
- `Channel/CleanCustom` and `Channel/ResetClock` appear in `ServerAndBlueCommand`. Untested.
- `Device/GetStorageStatus`: `DeviceStorageStatusHelper.request` checks support first. `DeviceFunction.java:1337–1372` does not enable `f16485E0` for `Lcd5Wifi` or `Lcd5Wifi_5G`. The response model includes `Full`. `clearCache` clears app data only.
- `MqttService` handles `Draw/NeedLocalData`. `DrawingRequest` (`SendLocal`) includes `ImageData`, `ImageFlag`, `Offset` and `TotalLen`; `SendRemote` references `FileId`. Neither send command is in the local JSON list. `Draw/SetInfo`, `Draw/SetSpeedMode`, `Draw/ExitSync` and `Draw/SendByLcdIndex` are listed but untested on the device.

### Android editor commands — APK only

| Command | Parameters and possible use |
| --- | --- |
| `Draw/SetSpeedMode` | `{"Command":"Draw/SetSpeedMode","LcdArray":[0,0,1,0,0],"Speed":100,"ScrollMode":0}` illustrates design speed and scrolling. Effects on an active `PlayGif` are unknown. |
| `Draw/SetInfo` | Text and effects: `LcdArray`, `Text`, `TextStartX`, `TextStartY`, `TextFrameWidth`, `textFrameHeight`, `TextFont`, `TextSize`, `TextColor`, `TextSpeed`, `TextEffect`, `PicEffect`. Not confirmed as a separate layer over arbitrary GIFs. |
| `Draw/SendByLcdIndex` | Integer `LcdIndex`. For `Lcd5WifiArch`, a matching MD5 within 20 seconds lets the app reassign a design without sending the file again (`DesignSendModel.java:112–134`). This does not establish a required second step after `/upload`. |
| `Draw/ExitSync` | Leaves editor sync; also handled in MQTT. Not a confirmed decoder reset. |
| `Draw/UpLoadAndSend`, `Draw/SendRemote` | Service delivery. `SendRemote` carries `FileId`, author information, name, LCD selection and sound rather than a LAN GIF URL. |
| `Draw/LocalEq`, `Draw/EqLocalHttp`, `Draw/NeedEqData` | Equalizer data. `EqLocalHttp` uploads multipart EQ animation; `NeedEqData` requests data over MQTT. Neither replaces `PlayGif`. |
| `Draw/NeedSendDraw`, `Draw/NeedLocalData` | Drawing transfer events rather than file display commands. |

Sources: `http/request/draw/*`, `view/fragment/designNew/model/DesignSendModel.java:68,283,457,503` and `http/mqtt/MqttService.java`. `DeviceAndServerCmd` in `HttpCommand.java:686` also lists audio, alarm, night preview, album, mixer and playlist controls for other models. A command name alone does not establish HW402 support.

## Queued reads on HW402

With `Command`, `DeviceId` and `LocalToken` in the base packet, the following returned code 0 and data:

| Command | Fields and sample readings |
| --- | --- |
| `Channel/GetClockInfo` | `{"ReturnCode":0,"Brightness":29,"ClockId":182,"LcdIndex":0}` without service fields. `ClockId` does not confirm visible content. |
| `Channel/GetOnOffScreen` | `OnOff`: 1 |
| `Channel/GetEqPosition` | `EqPosition`: 0, `LcdIndex`, `LcdIndependence`: 1007519 (meaning unknown) |
| `Tools/GetTimer` | `Minute`, `Second`, `Status`: 1:00, status 0 |
| `Tools/GetStopWatch` | `Status`: 2, meaning unverified |
| `Tools/GetScoreBoard` | `BlueScore`, `RedScore`: 0:0 |
| `Tools/GetNoiseStatus` | `NoiseStatus`: 2, meaning unverified |

Avoid background `Tools/Get*` polling until shared-mode changes have been ruled out. `Device/GetStorageStatus` and `Channel/GetAmbientLight` returned code 1. `Device/GetClockInfo`, `Channel/GetConfig` and `Channel/GetAllConf` returned only service fields.

Local requests for `Device/GetFileVersion`, `Device/GetUpdateInfo`, `Channel/Get5LcdInfo`, `Channel/Get5LcdInfoV2`, `Channel/GetAll` and `Device/GetStorageStatus` returned `1 / Only accept JSON parameters` even with valid JSON. This indicates rejection of that request, not necessarily a syntax error.

## Whole-file upload

`OkHttpUtils.java:303`, `BaseParams.java:254` and `DesignSendModel.java:295–366` show `POST :9000/upload` using `multipart/form-data`. The first part, `json`, is a JSON string. The next part's name and filename both match `FileName`. Android sets the file part's content type to `multipart/form-data`. Optional parts include an avatar and sound. `M3/F.java:405` defines `LcdIndex` as a five-screen selection array.

Example `json` part with placeholder IDs. The app builds filenames from the user ID and current time in milliseconds and takes `Flag` from a packet counter.

```json
{"Command":"Draw/PixelLocalHttp","DeviceId":123,"LocalToken":456,"AuthorId":0,"Flag":1,"FileName":"image-0-1700000000000","HeadFileName":"head-0-1700000000000","HeadFileId":"","NickName":"Local","ImageName":"POST","LcdIndex":[0,0,1,0,0]}
```

The next part is `name="image-0-1700000000000"; filename="image-0-1700000000000"` with raw bytes, not base64. The first test used one file without an avatar or sound. **Display failed:** HTTP 200, ReturnCode 0 in 42 ms for 7,558 bytes, but POST never appeared. The screens showed time, Stop watch, a blank center, 00 and 00. Earlier `Tools/Get*` requests included `GetStopWatch`. Which operation activated the stopwatch is unknown.

That first type 31 test used an incorrect header, `1f 02 01 f4 80 80`. For 128×128 the last two bytes must be `08 08`. The first test cannot establish compatibility.

### Android editor limits for 128×128

The ordinary animation editor caps sequences at 92 frames. Trace `view/fragment/designNew/DesignGridView.java` through the sixth argument of `PixelMainView.K1` to `BaseGridView.getMaxFrameCnt`. JADX simple mode omits a jump after assigning 92; fallback shows `goto L79`. `DesignOnclick.java:117–124,1169–1176` independently selects 92 when both sides are at least 64.

Editor intervals range from 40 to 1,000 ms (`Constant.java:326–327`, `DesignBase.java:167,235,350–353`, `DesignOnclick.java:584`, `PixelBean.java:300–306`). At 92 frames this gives 3.68 seconds at 25 FPS or 92 seconds at 1 FPS. These are editor settings, not established firmware or `PlayGif` limits.

### Verified JPEG sequences (type 31)

| Content | Frames × requested delay | Observed on HW402 |
| --- | --- | --- |
| Counter | 45 and 92 × 1,000 ms | Final number visible; looping not checked separately |
| Counter | 92 × 40 ms | Faster than at 1,000 ms |
| Counter | 91 × 55 ms and 125 × 40 ms | Both played; calculated duration about five seconds |
| Newton calendar, JPEG quality 70 | 125 × 40 ms, 593,840 bytes | Visually smoother than 96 and 160 ms delays |

125 frames was the longest successful sequence in this series, not an established firmware maximum. Actual frame rate and frame drops were not measured.

### Type 31 incident at 165 frames

All three two-frame loops visibly alternated at 500 ms per frame. A subsequent counter on screen two used 165 frames, quality 70, 30 ms per frame, 4.95 seconds and 165,037 bytes. HTTP 200 and code 0 arrived in 215 ms. All screens flashed and the device showed reconnection. Five seconds later the next connection failed with `ECONNREFUSED` and the queue stopped. No 255-frame file was sent.

The first `GetClockInfo` returned code 1 after 9.59 seconds. About 28 seconds after upload, `GetClockInfo` succeeded in 75 ms with a matching `DeviceId`. Neither the cause nor a full reboot was established. Do not treat 165 frames as a limit or retry automatically. Isolate frame count, size and interval. For duration tests, vary only the delay on a short sequence first.

The screens still showed Wi-Fi connection after the local API returned. `Channel/SetClockSelectId` with the current `ClockId` 182 returned code 0 without confirmed image recovery. Normal startup was confirmed after a manual power cycle.

### Preserving GIF bytes without re-encoding

The HW402 type 43 test used mask `[0,0,1,0,0]`, Flag 2, ImageName GIF43, header `2b 02 01 f4 08 08 00 00 00 00 00 00 04 d3` and a 1,235-byte GIF89a, totaling 1,249 bytes. Expected: two 500 ms frames with “43” alternating between cyan and orange and a moving white bar. Only `GetClockInfo` preceded the upload. No `Tools/*` commands were used.

`/upload` returned code 0 in 37 ms. A rotating Loading indicator appeared **only on screen three** and was still moving on recheck. This confirmed panel selection, not decoding. `HeadFileName` was present without a matching part. A repeat 6 minutes 16 seconds later omitted `HeadFileName`, kept `HeadFileId` empty and used a new filename and Flag 3. HTTP 200 and code 0 arrived in 57 ms. Loading remained.

The same screen then received type 31, `1f 02 01 f4 08 08`, Flag 4, ImageName JPEG31, no `HeadFileName`, 5,736 bytes. HTTP 200 and code 0 arrived in 30 ms. “31” replaced Loading without a reboot. Color changes and bar motion were not confirmed in that test.

### Binary container layout

The rectangular formats below use a six-byte header: `type:u8 | frame count:u8 | Speed:u16 BE | block rows:u8 | block columns:u8`. Each block is 16×16; see `bean/cloud/PixelBean.java:is128` and `W3/c.java:717`. Lengths are byte counts stored as big-endian uint32. Never wrap the frame counter modulo 256. No verified representation exists here for 1,320 or 1,485 frames. Precedence between `Speed` and variable GIF delays is unknown.

| Type | After the header | Android implementation |
| --- | --- | --- |
| 43 (`2b`), encodeGif | Text length, text, GIF length, GIF | `W3/c.java:l`; `W3/b.java:977–1003` extracts the GIF for the GIF library |
| 42 (`2a`), ZSTD | Text length, text, **compressed** stream length, one ZSTD stream for all frames | `W3/b.java:y`, lines 1905–1913. Raw size = rows × columns × 768 × frames. Not `zstd(file.gif)`. |
| 41 (`29`), mixed | Text length, text, then codec u8, packed length u32 BE and data per frame | `W3/b.java:k`, lines 1214–1256: 1 = ZSTD, 2 = JPEG |
| 26 (`1a`) | Length and native `PixelEncode128` output per frame, then optional length-prefixed text | `W3/c.java:i` |
| 31 (`1f`) | Length and JPEG per frame, then optional length-prefixed text | `W3/c.java:m`, e.g. `1f 02 01 f4 08 08` |

After the successful “31” display, two 49,152-byte RGB frames at 500 ms were compressed with ZSTD level 20 and verified by local byte-for-byte decompression. The following tests all returned HTTP 200 and code 0. Sizes exclude multipart overhead. The ZSTD tests used simple digits on black. The JPEG controls used identical two-frame “OK” images at 500 ms.

| Screen | Type | Flag | Bytes | Response | Observed |
| --- | --- | --- | ---: | ---: | --- |
| 2 | 42 ZSTD | 5 | 148 | 24 ms | Loading |
| 4 | 41 ZSTD | 6 | 184 | 41 ms | Loading |
| 2 | 31 JPEG | 7 | 6,299 | 34 ms | OK |
| 4 | 41 JPEG, codec 2 | 8 | 6,305 | 36 ms | Loading |
| 4 | 31 JPEG | 9 | 6,299 | 40 ms | OK |

The same JPEGs produced different results on screen four in containers 41 and 31. Screen three retained “31”. Frame transitions were not confirmed in these controls.

Types 41, 42 and 43 require **four zero bytes for the text length** when text is absent. A text-free type 43 GIF starts at offset 14. This Node.js example wraps a decoder-verified 128×128 GIF locally, without network access:

```js
function wrapGif128(gif, frames, speed) {
  if (!Buffer.isBuffer(gif) || gif.length < 13 ||
      !/^GIF8[79]a$/.test(gif.toString('latin1', 0, 6)) ||
      gif.readUInt16LE(6) !== 128 || gif.readUInt16LE(8) !== 128)
    throw new Error('Expected GIF 128x128');
  if (!Number.isInteger(frames) || frames < 1 || frames > 255 ||
      !Number.isInteger(speed) || speed < 0 || speed > 65535)
    throw new RangeError('Metadata does not fit the header');
  const h = Buffer.alloc(14);
  h[0] = 43; h[1] = frames; h.writeUInt16BE(speed, 2);
  h[4] = h[5] = 8; // h[6..9] = 0, no text
  h.writeUInt32BE(gif.length, 10);
  return Buffer.concat([h, gif]);
}
```

This reconstructs the wrapper. The APK creates GIFs from pixels via `M3/AbstractC0549h.java:i → gifEncode`. Substituting a ready-made GIF preserves its bytes but does not guarantee firmware acceptance. Check separately that the bytes from offset 14 match the original, that `/upload` responds and that the new artwork appears and moves. Keep `Tools/*` out of the same experiment.

**Why 600 KiB is not a confirmed device limit:** `PixelBean.pixelForLocalHttp → W3/c.java:F,d` chooses type 26 for ordinary 128×128 content and tries type 31 with quality adjustment above 614,400 bytes. A separate branch `j` can switch from 42 to 43 at 1,048,576 bytes or via a flag. These are app encoder choices for different profiles, not `Device/PlayGif` limits. Neither `Lcd5Wifi` nor `Lcd5Wifi_5G` was found to enable `f16490H`, which routes ordinary drawings to branch `j`. Types 42 and 43 remain experimental on HW402.
