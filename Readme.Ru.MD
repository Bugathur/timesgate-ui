# TimesGate UI — веб-контроллер для Divoom Times Gate

[English](README.md) · **Русский** · [Установка с помощью агента](INSTALL-AGENT.md)

![Djinn · Sunbreak · Outrun · Cirrus · Paper Twins](docs/afterglow.gif)

Пять экранов 128×128 можно настроить по отдельности. Например, на первом показывать доступность сайтов, на втором — состояние агентов Paseo, в центре — часы и ближайшую встречу, справа — нагрузку серверов и активность GitHub. Данные и анимацию обновляет сервер, поэтому вкладку браузера можно закрыть.

На каждом экране можно выбрать свою тему. В пяти лентах на этой странице показаны 25 тем. На четвёртом экране — реальные показатели компьютера во время отрисовки. Имена хостов и остальные данные придуманы для примера.

В первой ленте один кот печатает, второй ждёт ответа, а третий спит. Рядом машина Outrun мчится к закату, а длина облаков показывает нагрузку на сервер.

![Bat Orchard · Lift Off · Umbra · Potion · Maki Express](docs/cirrus.gif)

## Быстрый старт: Linux и Docker Compose

Для знакомства с темами часы и ключи API не нужны. Можно передать агенту [готовую инструкцию](INSTALL-AGENT.md) или выполнить на компьютере с Git, Docker и плагином Compose:

```sh
git clone https://github.com/Bugathur/timesgate-ui.git
cd timesgate-ui
sh scripts/compose-start.sh
```

Откройте [контроллер](http://127.0.0.1:47802) на том же компьютере. В разделе **Темы → Галерея** выберите виджет и переключайте демонстрационные данные. По умолчанию Compose слушает только локальный адрес, отправка на часы выключена.

![Rainblock · Burrow · Plasmatic · Rain Runner · Tilt](docs/bento-shift.gif)

## Подключение часов

1. Подключите часы и сервер к одной доверенной сети. В корне проекта создайте `.env` по образцу ниже. Вместо `SERVER_LAN_IP` в обеих строках подставьте локальный IPv4-адрес **сервера**, доступный часам.

   ```dotenv
   TG_BIND_ADDRESS=SERVER_LAN_IP
   TG_RESOURCE_BASE_URL=http://SERVER_LAN_IP:47802
   TG_DEVICE_ENABLED=0
   ```

2. Выполните `docker compose up -d`. Откройте `http://SERVER_LAN_IP:47802` и настройте устройство и панели. Часы загружают изображения с сервера сами, поэтому `localhost` в адресе ресурсов не подойдёт.
3. Для включения отправки замените `TG_DEVICE_ENABLED=0` на `TG_DEVICE_ENABLED=1`, повторите `docker compose up -d` и проверьте состояние в **Устройство → Отправка на устройство**.

**Доступ к контроллеру** даёт возможность управлять часами и менять настройки. Не открывайте порт в интернет. Сохраняйте `.env` и `runtime/` отдельно от исходного кода: в них могут быть токены, адреса календарей и личные файлы.

![Ember Express · Dune Rally · Tidal Sail · Skyport · Rallye](docs/tidal-sail.gif)

## Темы и документация

Попробуйте встроенную **Outrun** или установите тему из каталога `themes/`. Для **Sunbreak**, **Cirrus** и **Boreal** на компьютере установщика нужны Chrome и `puppeteer-core`. Подробности — в [руководстве по пакетам тем](docs/theme-packages.md).

![Moss · Boreal · Kitsune · Origami Core · Grimoire](docs/sunbreak.gif)

| Задача | Руководство |
| --- | --- |
| Установить без Docker или настроить Raspberry Pi | [Руководство на английском](GUIDE.md) |
| Настроить источники данных, выбрать темы и расписание смены | [Панели мониторинга](docs/dashboard.md) |
| Развернуть сервер, назначить экраны и настроить редактор | [Docker и Hardware 402](docs/deployment.md) |
| Загрузить GIF или выбрать фон из каталога | [Медиатека и Divoom Gallery](docs/gallery.md) |
| Написать тему или плагин | [Пакеты тем](docs/theme-packages.md) · [API плагинов](PLUGINS.md) |
| Разобраться в отрисовке и обмене с часами | [CPU и GPU](docs/rendering.md) · [Наблюдения по протоколу HW402](docs/HW402-protocol.md) |
| Найти нужный модуль в исходниках | [Карта репозитория](Agents.MD) |

## Авторы и лицензия

Неофициальный форк [TimesGate Controller](https://github.com/imapping/timesgate-controller) Гэри Николсона (Gary Nicholson), [MIT](LICENSE). Проект не связан с Divoom. См. также [сведения о servoom](vendor/servoom/UPSTREAM.md) и [сторонних сервисах](GUIDE.md#third-party-services).
