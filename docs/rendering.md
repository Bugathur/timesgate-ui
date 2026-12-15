# CPU и NVIDIA: генерация анимаций

Образ по умолчанию (`cpu`) не требует графического драйвера. Для `gpu` нужен
драйвер NVIDIA на хосте и доступ к EGL и GLES 3.1. При настроенном NVIDIA
Container Toolkit используйте `docker compose -f compose.yaml -f compose.gpu.yaml`
вместо `docker compose`. Эти файлы описывают рабочий контроллер, для теста
на отдельном контуре достаточно команд ниже.

## Контур без сети и состояния контроллера

Из корня репозитория timesgate-ui:

```bash
docker build --target cpu -t tg-render:cpu .
docker build --target gpu -t tg-render:gpu .
bash scripts/render-lab.sh cpu node scripts/render-bench.cjs 7
bash scripts/render-lab.sh gpu node scripts/render-bench.cjs 7
```

Скрипт запускает одноразовый контейнер без сети и данных контроллера. Для GPU
нужен Docker с CDI и устройство `nvidia.com/gpu=0` в `nvidia-ctk cdi list`.
Как и в Compose, библиотеки подключает CDI. В тесте fallback отключён. Успешный
GPU-прогон требует реального NVIDIA GL_RENDERER. Для штатных unit-тестов с
имитатором транспорта используйте окружение как при локальном `npm test`:

```bash
bash scripts/render-lab.sh cpu env -u TG_DEVICE_ENABLED -u TG_V3_PYTHON npm test
bash scripts/render-lab.sh gpu env -u TG_DEVICE_ENABLED -u TG_V3_PYTHON npm test
```

## Реализация

На сервере с GTX 1060 локальный `compose.override.yaml` расширяет `app` из
`compose.gpu.yaml`. Обычный `docker compose up -d --build` здесь выбирает GPU.
Явный `docker compose -f compose.yaml up -d --build` выбирает базовую сборку.

Для экранов HW402 с `TG_DASHBOARD_JPEG31=1` шейдеры Outrun, Matrix Rain
и Bellows (только Host Resources с метриками) возвращают полные RGBA-кадры
порциями до 32 через `renderer/worker.js`. `dashboard/jpeg.js` кодирует их
в JPEG на CPU. Другие JPEG-сцены рисуются на CPU: стадия индексации палитры
нужна только GIF. В `renderer.last` поле `format` различает задания `JPEG31`
и `GIF`; оно описывает последний вызов воркера, а не все текущие экраны.

`TG_RENDER_BACKEND=cpu|gpu|auto`, `TG_RENDER_FALLBACK=cpu|off`,
`TG_RENDER_TIMEOUT_MS=60000`. В режимах gpu/auto приложение пробует EGL при
первой анимации. При ошибке и включённом fallback задача повторяется на CPU,
через минуту разрешается новая попытка GPU. Это не заменяет настройку Docker:
если сам контейнер не запускается из-за отсутствия NVIDIA runtime, используйте
CPU-сборку. В `/api/system` и на панели системы показывается результат последнего
задания, а не только запрошенный режим.

`dashboard/art.js` готовит первый кадр на CPU. Асинхронный `prepare()` передаёт
снимок данных длительной анимации в дочерний процесс. Один процесс сохраняет
контекст и программу между задачами. Очередь ограничена 32 заданиями. Прямой
синхронный getter `.gif` оставлен для инструментов и CPU-эталона. Статические
тайлы, короткие phased-анимации и отдельный Python-рендерер V3 не используют EGL.

Шейдеры `renderer/compute.glsl` строят Outrun и Matrix Rain, а также Bellows
для host-resources с метриками. Шрифты и статические слои рисует Canvas.
Другие motion-темы используют Canvas с GPU-индексацией. Контроллер не исполняет
произвольный GLSL из пакетов. Выбор общей палитры, дельты и GIF LZW остаются на CPU.
Смена backend не меняет частоту, протокол или расписание показов.

## Результаты 14 декабря 2026

i9-10940X и GTX 1060 6 GB. Медиана семи повторов после прогрева, 128×128,
33 кадра/с. Для каждого GIF создаётся новый кэш; учтены подготовка первого
кадра, IPC, рендер и кодирование. Время сети и устройства не входит. `rawMs` —
отдельное измерение одного уникального цикла первой страницы с чтением RGBA.

| Виджет / тема | GIF, с | CPU, мс | GPU-сборка, мс | Ускорение | MAE RGB / 255 |
|---|---:|---:|---:|---:|---:|
| Calendar / Outrun | 12 | 938.65 | 81.58 | 11.51× | 0.0283 |
| Uptime / Matrix Rain | 12 | 1325.87 | 84.72 | 15.65× | 0 |
| Host Resources / Bellows | 45 | 447.53 | 77.17 | 5.80× | 0.0776 |
| Paseo / Bento Shift | 5 | 193.70 | 186.35 | 1.04× | 0 |

Сравнение с CPU выполняется после декодирования всех кадров в Pillow, включая
восстановление дельт. Проверяются размеры, количество кадров, задержки каждого
кадра и средняя абсолютная ошибка RGB. Измерения относятся к демонстрационным
данным `active`, эффект зависит от темы и состояния виджета.
