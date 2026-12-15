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

Open **Устройство → Отправка на устройство** to check connection status, retry immediately or pause output. A manual pause survives restarts. Select **Возобновить** to resume.

## Independent screens

Plugin controls contain five screen checkboxes. Apply screens assigns exactly the checked slots and releases this plugin’s previously owned unchecked slots; another plugin can own the remaining slots. Unchecking all slots and applying removes this plugin’s assignments. SDK additive assignment behavior is retained unless replace is explicitly requested. Sending native content or a clock to one slot releases only that slot. Existing five-screen layouts retain their tile coordinates and panorama offsets. A plugin returning a single job at screen 0 is replicated to its selected slots. Plugin settings remain shared across those slots, as in the original SDK.

The native plugin stores documents in the original Divoom format, supports JSON import/export, editable properties, approximate previews and GIF upload. Native firmware fonts are not browser fonts: previews are approximate. Use NewFlag 0 to update selected TextIds without a background. Initial setup should use NewFlag 1 with a reachable background GIF. Device polling of type 23 values does not cause composition resends.

HTTP source fields: url, method, headers, query, dotted JSON path, interval (milliseconds), and format (`{value}`). Concurrent requests for a source are shared and cached across screens. GET `/value` returns no configuration or headers. Configure/test sources from the local network. Configured sources are refreshed by an independent server timer and shared with device requests and plugins. The source interval controls acquisition; native update_time controls device HTTP polling; plugin render/send intervals are separate. Failed automatic acquisitions back off for at least ten seconds.

## Gallery and media

See [Divoom Gallery](gallery.md) for servoom dependencies, library persistence, account connection, media SDK and resource reuse.

## Русский интерфейс и настройка панелей

Основной путь: **Контент → Библиотека и каталог Divoom → загрузить файл или открыть каталог → Выбрать фоном → Редактор оформлений**. Загруженные изображения и GIF сразу появляются в библиотеке; обновлять список вручную не нужно. Все декодированные GIF доступны как фон, включая графические ресурсы циферблатов. Уже нарисованный текст остаётся частью изображения.

В редакторе слева находятся элементы и фон, в центре — предпросмотр, справа — свойства выбранного элемента. Текст можно перетаскивать мышью или перемещать стрелками (Shift — шаг 8 пикселей). Предпросмотр обновляется при редактировании; значения HTTP-метрик подгружаются при выборе источника. Нативные шрифты на устройстве могут отличаться от приблизительного браузерного отображения.

Для метрики выберите **Что показывать → Метрика из HTTP**. Можно выбрать существующий источник или настроить новый прямо из элемента: после сохранения он будет назначен автоматически. Обычные настройки — адрес API, поле ответа, интервал в секундах и формат `{value}`. Заголовки и параметры вводятся отдельными строками; метод и тело запроса находятся в дополнительных настройках. Внутренние идентификаторы генерируются автоматически, названия оформлений и источников могут быть русскими.

**Сохранить** сохраняет оформление на сервере. **Показать на экране** отправляет его только на выбранный экран. Копирование, импорт, экспорт и нативный JSON находятся в раскрываемом разделе. Если все элементы удалены, на выбранном экране останется только фон.

В панели плагина выберите экраны и нажмите **Назначить и обновлять**. Новый плагин по умолчанию выбирает один экран. Предпросмотр доступен в самой панели. Разовый показ, интервалы отправки/перерисовки и автоматическое обновление доступны в дополнительных настройках. Закрытие страницы не останавливает серверные обновления.

Настройка LAN-адреса ресурсов также доступна в Web UI: «Устройство → Адрес ресурсов для часов». Она сохраняется в `data/resource-settings.json`, имеет приоритет над `TG_RESOURCE_BASE_URL` и переживает перезапуск. Изменение используется новыми назначениями; абсолютные адреса уже сохранённых оформлений автоматически не переписываются.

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
