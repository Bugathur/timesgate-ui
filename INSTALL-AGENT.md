# Install TimesGate UI with an AI agent

Copy the prompt below into a coding agent with terminal access to your Linux host. The default result is a local preview. For a remote server, use an SSH tunnel to view it from your computer.

```text
Install TimesGate UI from https://github.com/Bugathur/timesgate-ui.git on this Linux host using Docker Compose. Carry out the installation and verify it. Use the CPU backend and demo data. Do not send commands to a physical device.

1. Check for an existing checkout, a running installation and port 47802 in use. Check git, docker info and docker compose version. If a dependency is missing, identify the OS and explain what is needed before making system-wide changes. If another installation or service is active, report it and ask which target to use. Preserve existing settings, volumes and local changes.

2. Reuse an existing clean checkout of this project or clone it into a new timesgate-ui directory. Work from its root. Read README.md, docs/deployment.md, compose.yaml and scripts/compose-start.sh. Use this fork, not the upstream controller. Do not print .env, tokens, calendar URLs or runtime data.

3. For a fresh install use the Compose defaults: TG_BIND_ADDRESS=127.0.0.1, TG_DEVICE_ENABLED=0, TG_RENDER_BACKEND=cpu. Check that overrides, environment variables and existing settings do not change these values before starting. If they conflict, stop and explain the conflict without dumping the configuration. Validate with docker compose config --quiet.

4. Run sh scripts/compose-start.sh. This seeds missing plugins and starts the app. Check docker compose ps and wait for GET http://127.0.0.1:47802/health to return HTTP 200 with {"ok":true}. Verify that the home page loads. If the service fails, inspect the app logs locally and summarize the cause without secrets. Do not delete runtime data or reset Docker.

5. Report the installation directory, revision, URL, health check result and device-output state. Tell me how to open Themes → Gallery, stop the app with docker compose stop and restart it with docker compose start. If I am connecting over SSH, show an SSH port-forward example using a placeholder user and host.

6. Only if I request hardware setup, ask for the server's trusted LAN IPv4 address and the target device. Follow README.md to set TG_BIND_ADDRESS and TG_RESOURCE_BASE_URL while keeping output disabled. Confirm the new health endpoint. Let me enter credentials in the UI. Enable output only when I ask to start sending to the selected device. Do not publish the controller to the internet.
```
