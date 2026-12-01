# PSX-Hub 1.5.0

- Renamed and rebranded the desktop app as PSX-Hub with the supplied PSX logo for the Windows app icon and in-app branding.
- Replaced the separate Chiaki desktop window with an in-app Remote Play renderer. Chiaki-NG's session engine runs as bundled WebAssembly and draws video onto PSX-Hub's canvas.
- Added PSX-Hub branding and a redesigned Remote Play console, pairing, settings, and streaming interface.
- Stream audio/video, pairing, discovery, gamepad input, and settings run in PSX-Hub's persistent remote session.
- Leaving Remote Play closes its renderer to release stream decoder and UI memory. Closing the app also closes its local Remote Play network service.
- Updated the hub UI and PlayStation Game Library destination. The library opens Recently Purchased in the shared persistent PlayStation session.
- Added best-effort automatic Online ID/avatar display based on identity information exposed by the signed-in PlayStation page, cached locally for subsequent launches.

First use still requires PlayStation web sign-in and manual console pairing with the console PIN. Remote Play is limited to LAN/manual IPv4; PSN hole-punching is not available in this engine build.
