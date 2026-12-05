# Local setup and automatic startup

The [public website](https://pokemon-living-world.smokypanel7.chatgpt.site/) needs
no local setup. These instructions are only for running your own offline copy.

## Local server

Place the complete project in a stable folder. Double-click `start.command`, or
run `python3 scripts/serve.py` from that folder. Open `http://127.0.0.1:4173/` on
the same computer. Keep Terminal open; **Control-C** stops the server. Python 3
is required, but Node.js and npm are unnecessary for a prebuilt copy.

The server listens only on the loopback interface. `127.0.0.1` always refers to
the computer opening the URL. It is not a remotely accessible web address.

## Optional macOS login startup

The project does not install services. To start the local server when you log
in, place the folder somewhere permanent, for example
`~/Applications/pokemon-living-world`. Documents and Downloads can have
background-access restrictions. Stop any manually started server first.

From the project's final location:

```sh
mkdir -p "$HOME/Library/LaunchAgents"
world_agent="$HOME/Library/LaunchAgents/local.pokemon-living-world.plist"
python3 scripts/login_plist.py > "$world_agent" && launchctl bootstrap "gui/$(id -u)" "$world_agent"
```

The generated agent uses the current Python executable and project directory,
and serves port 4173. If you move the folder, disable and regenerate the agent.
To disable it and retain the configuration in your current directory:

```sh
world_agent="$HOME/Library/LaunchAgents/local.pokemon-living-world.plist"
launchctl bootout "gui/$(id -u)" "$world_agent"
mv -i "$world_agent" ./local.pokemon-living-world.plist.disabled
```

[Apple's launch-agent documentation](https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/BPSystemStartup/Chapters/CreatingLaunchdJobs.html).

## Troubleshooting

- **Address unavailable:** start the server on this Mac, or use the public HTTPS URL.
- **Port occupied:** first check whether the world is already running. Otherwise
  use `python3 scripts/serve.py --port 4180` and change the URL to port 4180.
- **Old version:** reload once after updating. Periodic reload is unnecessary.
- **Paused wallpaper:** check Plash's enabled state and battery-related settings.
- **Unexpected crop or scale:** choose **Auto · Whole scene** in quick settings to see every entrance. At 100% zoom, 1024 × 600 and DPR 1 give an exact 2× scale. [View and framing](DISPLAY.md)
- **Different saved progress:** the public site, local server, local files, and
  Plash use separate browser storage. Settings are not synchronized between them.
