# Shader Lab

Лаборатория работает отдельно от очереди устройства. Для горячей установки сцен см. docs/theme-packages.md и каталоги themes/fjord, themes/pelagia, themes/umbra. Входом служат модели виджетов из public/theme-demo.js. Данные не отправляются в сеть. В пакеты тем не добавлена возможность исполнения произвольного GLSL.

Из корня timesgate-ui соберите автономный HTML для браузера с WebGL 2.

    node hybrid/preview.cjs /tmp/tg-light --html

Откройте /tmp/tg-light/lab.html. Сравнить сцены можно при одинаковой фазе, на паузе, с данными и без них. По умолчанию браузер использует частоту обновления экрана. Методы hybrid(canvas, sources) и возвращаемый draw(name, id, slide, phase, show) принимают доверенные исходники и модель одной страницы. Фаза задаётся долей пятисекундного цикла. Общий фрагментный шейдер common.glsl соединяется с функцией scene каждой темы. WebGL рисует фон, Canvas 2D накладывает читаемые подписи.

Для экспорта нужны зависимости timesgate-ui, Chrome и puppeteer-core 24 (в текущей рабочей области доступен из родительского проекта). Путь к Chrome задаётся переменной CHROME. В режиме экспорта разрешён программный SwiftShader. Используйте только доверенный локальный код.

    node hybrid/preview.cjs /tmp/tg-light --check
    node hybrid/preview.cjs /tmp/tg-light
    node -p "JSON.stringify(require('./public/theme-demo')('active')['host-resources'])" > /tmp/hosts.json
    node hybrid/preview.cjs /tmp/tg-light --render fjord host-resources /tmp/hosts.json

Проверка создаёт три PNG-сетки по 15 сочетаний. Полный запуск также создаёт GIF каждой сцены на первом слайде и две сравнительные ленты. Отдельные GIF проходят через dashboard/motion-gif.js. Ленты используют собственную палитру на кадр и предназначены для просмотра. Режим --render принимает fjord, pelagia или umbra, идентификатор виджета и JSON модели. Поддерживаются одна страница либо до трёх слайдов с длительностью 15 или 20 секунд. Частота 33 FPS сохраняется на всей ротации.

## Типографика

Встроенные начертания Oswald 600 (fjord), Comfortaa 700 (pelagia) и Exo 2 700 (umbra) поставляются в fonts/ по SIL OFL 1.1. Источники WOFF2 — @fontsource/oswald 5.3.1, @fontsource/comfortaa 5.3.1 и @fontsource/exo-2 5.3.1. Сборка включает обе части каждого шрифта (латиница и кириллица) и лицензии в автономный HTML. Загрузки из сети при просмотре нет. Дождитесь window.ready перед отрисовкой. Оформление данных находится в type.js. Дополнительная лента zoom.gif показывает результат при двукратном увеличении без сглаживания.
