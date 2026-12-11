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

## Русский интерфейс и настройка панелей

Основной путь: **Контент → Библиотека и каталог Divoom → загрузить файл или открыть каталог → Выбрать фоном → Редактор оформлений**. Загруженные изображения и GIF сразу появляются в библиотеке; обновлять список вручную не нужно. Все декодированные GIF доступны как фон, включая графические ресурсы циферблатов. Уже нарисованный текст остаётся частью изображения.

В редакторе слева находятся элементы и фон, в центре — предпросмотр, справа — свойства выбранного элемента. Текст можно перетаскивать мышью или перемещать стрелками (Shift — шаг 8 пикселей). Предпросмотр обновляется при редактировании; значения HTTP-метрик подгружаются при выборе источника. Нативные шрифты на устройстве могут отличаться от приблизительного браузерного отображения.

Для метрики выберите **Что показывать → Метрика из HTTP**. Можно выбрать существующий источник или настроить новый прямо из элемента: после сохранения он будет назначен автоматически. Обычные настройки — адрес API, поле ответа, интервал в секундах и формат `{value}`. Заголовки и параметры вводятся отдельными строками; метод и тело запроса находятся в дополнительных настройках. Внутренние идентификаторы генерируются автоматически, названия оформлений и источников могут быть русскими.

**Сохранить** сохраняет оформление на сервере. **Показать на экране** отправляет его только на выбранный экран. Копирование, импорт, экспорт и нативный JSON находятся в раскрываемом разделе. Если все элементы удалены, фон показывается через существующую команду `Device/PlayGif`, без пустой команды `Draw/SendHttpItemList`. Остальные экраны сохраняются. Этот новый переход проверен на mock-транспорте; в рамках доработки UI дополнительные команды физическому устройству не отправлялись.

В панели плагина выберите экраны и нажмите **Назначить и обновлять**. Новый плагин по умолчанию выбирает один экран. Предпросмотр доступен в самой панели. Разовый показ, интервалы отправки/перерисовки и автоматическое обновление доступны в дополнительных настройках. Закрытие страницы не останавливает серверные обновления.

Локализация встроенных панелей и динамических уведомлений: `public/i18n.js` и `public/locales/ru.json`. JSON API, значения полей, исходные названия каталога и пользовательские данные не переводятся. Для нового пользовательского содержимого используйте `translate="no"`; административные элементы сторонних плагинов переводятся, если их строки есть в словаре. Независимый UX-аудит выполнен после реализации, обнаруженные блокирующие переходы исправлены.

Настройка LAN-адреса ресурсов также доступна в Web UI: «Устройство → Адрес ресурсов для часов». Она сохраняется в `data/resource-settings.json`, имеет приоритет над `TG_RESOURCE_BASE_URL` и переживает перезапуск. Изменение используется новыми назначениями; абсолютные адреса уже сохранённых оформлений автоматически не переписываются.

### Times Gate 2 native text IDs and explicit apply

On the target Hardware 402 device, physical checks on 2026-12-11 showed text with
TextId 2/3/4 simultaneously, while otherwise identical items 0/1 were not visible.
The original text, font 4, height 20 and position worked after changing only ID 0
to 2. This is a compatibility rule for the tested native editor path, not a claim
that the public Divoom protocol universally forbids IDs 0/1.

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

## Редактор и выбор содержимого

Редактор использует единый визуальный выбор графики: локальная библиотека, каталог
Divoom, загрузка файла или импорт HTTP/HTTPS-ссылки. Все четыре способа возвращают
ресурс в текущий элемент; выбор и отмена не меняют раздел навигации и не отправляют
команды часам. Такой же выбор применяется для трёх состояний плагина анимаций.

В редакторе доступны отмена и повтор правок (включая удаление и перемещение).
История ограничена текущим открытым оформлением. Сохранение оформления и сохранение
источника разделены; при создании источника из элемента или плагина после сохранения
он привязывается к инициатору. Проверка HTTP API позволяет выбрать поле ответа и
сразу увидеть отформатированное значение. После изменения запроса прежний образец
сбрасывается. Параметры авторизации по-прежнему остаются на сервере.

Каталог шрифтов и исходные файлы кэшируются в `data/fonts` (постоянный Docker volume).
Образцы строятся из оригинальных битовых матриц Divoom; графические контейнеры
разбирает существующий servoom. Формат матриц сверён с официальным
[Divoom timesgate_dail_tool](https://github.com/DivoomDevelop/timesgate_dail_tool).
Один компонент рисует текст и в редакторе, и на пяти плитках главного экрана.
В выборе шрифта показывается текущий текст; недостающие символы и недоступные
файлы исключают подтверждение неподходящего варианта. Для анимированных шрифтов
образец показывает первый кадр с соответствующей подписью. Браузерная прокрутка
показывает направление и размещение; её скорость не является измерением прошивки.
Погода и другие данные, которые известны только устройству, не подменяются текстом
с названием типа.

Навигация сохраняет историю URL: кнопка браузера «Назад» возвращает предыдущий
раздел. Опрос состояния не пересоздаёт кнопки выбранного экрана и не сбрасывает фокус.
Выбор плагина для экрана отделён от администрирования плагинов. Каталог циферблатов,
открытый с одного экрана, начинает с вариантов для одного экрана.

Пользовательские сцены сохраняют доступные назначения всех пяти экранов, включая
нативные оформления, ресурсы библиотеки, циферблаты и плагины. Перед сохранением
показан состав и экраны, которые не удаётся восстановить (например, сырая отправка
без исходного ресурса). Сцены по-прежнему хранятся в браузере; это явно указано при
сохранении. Чтение формата времени/температуры отображает значение только при наличии
соответствующих полей в ответе устройства; один успешный ответ без полей не выдаётся
за прочитанные настройки.
