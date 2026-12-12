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

Anonymous category/search listings and FileId downloads work in the live checks. No account is required to browse and import those resources. Optional Divoom login uses the servoom login contract. The password is hashed server-side for login and discarded; only the account UserId and token are stored in `runtime/data/divoom-account.json`, with server-only file permissions. Tokens are not returned to the browser or device. Disconnect clears local credentials without logging the mobile app out.

`Cloud/GalleryInfo` and the clock-store operations may require login. `Channel/StoreClockGetClassify` and `Channel/StoreClockGetList` also require a device bound to that account. The UI provides account connection and calls using the selected saved DeviceId; no account was supplied for a bound-device clock-store check in this session. Authentication errors are reported as such, not as evidence that source files do not exist.

API requests are paced with a 2.1 s gap, one attempt, and a one-minute cooldown for ReturnCode 12. Listing pages are cached for a minute. Cloud listings have server-side depth/rate limits documented by servoom; the app does not impose an extra artificial catalog restriction. File downloads and local reuse are independent of cloud listing authentication.

## Clock resources

The existing Clock faces section includes Assigned clock resources with real decoded previews and import. The Gallery also offers Resources of assigned Clock faces and manual FileId import. `ClockImagePixelId` is fetched from the existing `Channel/Get5LcdInfoV2` integration.

Four actual resources (ClockIds 182, 108, 240 and 196) decoded successfully as format 17, 64×64, one frame. These are rendered graphics, not native item-list documents; the weather example already contains time, date, temperature and forecast pixels. They can be reused as graphics but are not advertised as clean backgrounds or editable text/metric layouts. Full source-layout recovery remains a separate question, pending authenticated bound-device store responses.

## Verification boundaries

The browser gallery, real previews, anonymous 128×128 catalog access, several format-26 static/animated resources, format-39 layer files, four ClockImagePixelId files, exact uploaded-GIF retention, duplicate detection, unsupported-file retention and SDK rendering/native state selection with a device stub were exercised. New gallery/native-composition physical checks have not been run after the owner's request to stop repetitive hardware testing; earlier confirmed physical checks are documented in deployment.md. Do not equate transport acknowledgements with visible rendering or autonomous HTTP polling.

Verification (2026-12-10): real cloud resources decoded as formats 26 and 39; four ClockImagePixelId resources decoded as format 17. Formats 31 and 40 additionally passed synthetic two-frame 128×128 tests through the same application adapter; this is not a claim of live cloud verification for those two formats. Truncated format-31 data is retained as unsupported instead of accepting blank or partial animation fallback. Container restart preserved the library index and all 20 stored originals byte-for-byte.

Search pagination uses a cached first block of up to 100 cloud records: live anonymous SearchGalleryV3 offset requests returned empty while those records were present in the first block. UI pages slice the block locally; later offsets still use the cloud API. This is not a claim that the entire matching catalog contains at most 100 records. Details disclosures show original metadata, including source IDs, tags and descriptions when supplied.

## Синхронизация и случайные заставки

Откройте «Библиотека и каталог Divoom» → «Загрузка всей коллекции и случайные заставки». Запуск обходит доступные категории сначала для 128×128, затем для остальных размеров. Первый проход сортируется по популярности, второй по новизне в пределах каждого размера. Режим подписок доступен после входа. Пропускаются ресурсы ламп. Сервис запрашивает анимации, но облако иногда возвращает одиночные изображения. Они остаются в библиотеке и не участвуют в ротации. Количество найденных записей включает повторные появления в разных категориях. Сервер не сообщает достоверный размер всего каталога.

Состояние обхода в `runtime/data/gallery-sync.json` сохраняется после каждого шага. Пути к файлам и метаданные массового импорта индексируются в `runtime/data/gallery-assets.sqlite`. Для резервной копии нужны и каталог данных, и `runtime/uploads/library`. Обновлённый код плагина должен быть в `runtime/plugins/gallery`. Перед заменой проверьте локальные изменения. Автосинхронизация начинает новый обход спустя сутки после завершения предыдущего. При достижении настроенного лимита или остатке менее 1 ГиБ загрузка приостанавливается. Прогресс по объёму приблизительный, так как производные файлы могут появляться и после импорта.

Заставки используют только локальные анимации. В дополнительных действиях карточки можно отметить избранное или запретить показ. Настройки позволяют выбрать экраны, исключить категории, ограничить длительность файла и настроить повторы. По умолчанию каждые 3–6 минут заставка на 8 секунд занимает один из пяти экранов. При неизменном наборе доступных панелей каждая участвует один раз за круг в случайном порядке. Последняя панель круга не повторяется первой в следующем, если есть выбор. Прогресс сохраняется при перезапуске. Интервал между запусками равен минимальному интервалу плюс случайное число секунд от нуля до заданной добавки. Нулевая добавка возвращает фиксированное расписание. Если заранее выбран экран ресурсов, контроллер пропускает перезапуск цикла, если он не успеет завершиться до заставки. Экран с важным уведомлением сохраняет приоритет. Возврат перерисовывает последние данные плагина, а ручное переназначение отменяет возврат. Постоянные назначения сохраняются.
