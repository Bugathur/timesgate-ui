# TimesGate UI — a web controller for Divoom Times Gate

**English** · [Русский](Readme.Ru.MD) · [Install with an AI agent](INSTALL-AGENT.md)

![Djinn · Sunbreak · Outrun · Cirrus · Paper Twins](docs/afterglow.gif)

Turn five 128×128 displays into a dashboard you can read across the room. Choose a widget for each screen, pick a theme, and close the browser. The server keeps the displays up to date.

Each screen can use a different theme. The five strips on this page show 25 themes. From left to right: website uptime, Paseo agents, the next meeting, server resources and GitHub pull requests. The fourth screen shows readings captured during rendering. Host names and other data are examples.

In the first strip, one cat types, one waits for an answer and one sleeps. Next to them, the Outrun car races toward the sunset and clouds show the load on the server.

![Bat Orchard · Lift Off · Umbra · Potion · Maki Express](docs/cirrus.gif)

## Try it on Linux with Docker Compose

You can explore the theme gallery without a device or API keys. Give your agent the [installation prompt](INSTALL-AGENT.md), or run these commands with Git, Docker and the Compose plugin installed:

```sh
git clone https://github.com/Bugathur/timesgate-ui.git
cd timesgate-ui
sh scripts/compose-start.sh
```

Open the [controller](http://127.0.0.1:47802) on the same computer. Under **Themes → Gallery** (Темы → Галерея), switch between active, idle and error states. The default Compose setup listens on localhost with device output disabled.

![Rainblock · Burrow · Plasmatic · Rain Runner · Tilt](docs/bento-shift.gif)

## Connect your Times Gate

1. Connect the server and the device to the same trusted network. Create `.env` in the project root. Replace both instances of `SERVER_LAN_IP` with the **server’s** local IPv4 address.

   ```dotenv
   TG_BIND_ADDRESS=SERVER_LAN_IP
   TG_RESOURCE_BASE_URL=http://SERVER_LAN_IP:47802
   TG_DEVICE_ENABLED=0
   ```

2. Run `docker compose up -d`. Open `http://SERVER_LAN_IP:47802` and configure the device and widgets. The device downloads images directly from the server, so the resource URL must be reachable from the device.
3. Set `TG_DEVICE_ENABLED=1`, run `docker compose up -d` again and check **Device → Device output** (Устройство → Отправка на устройство).

Keep the controller on a trusted network. Clients with access can change settings and control the displays. Back up `.env` and `runtime/` privately; they can contain credentials, calendar URLs and personal files.

![Ember Express · Dune Rally · Tidal Sail · Skyport · Rallye](docs/tidal-sail.gif)

## Themes and guides

Try **Outrun** from the built-in collection or install a package from [`themes/`](themes/). **Sunbreak**, **Cirrus** and **Boreal** use Chrome and `puppeteer-core` on the computer preparing the theme. See the [theme package guide](docs/theme-packages.md) for setup.

![Moss · Boreal · Kitsune · Origami Core · Grimoire](docs/sunbreak.gif)

| Task | Guide |
| --- | --- |
| Run directly with Node.js or set up a Raspberry Pi | [Controller guide](GUIDE.md) |
| Configure data sources and rotate themes | [Dashboards](docs/dashboard.md) |
| Deploy the server and assign screens | [Docker and Hardware 402](docs/deployment.md) |
| Import animations and choose backgrounds | [Media library and Divoom Gallery](docs/gallery.md) |
| Build a theme or plugin | [Theme packages](docs/theme-packages.md) · [Plugin API](PLUGINS.md) |
| Understand rendering and device commands | [CPU and GPU](docs/rendering.md) · [HW402 protocol notes](docs/HW402-protocol.md) |
| Find the relevant source files | [Repository map](Agents.MD) |

## Credits and license

An unofficial fork of Gary Nicholson’s [TimesGate Controller](https://github.com/imapping/timesgate-controller), released under the [MIT license](LICENSE). This project is independent of Divoom. See also [servoom attribution](vendor/servoom/UPSTREAM.md) and [third-party services](GUIDE.md#third-party-services).
