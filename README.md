<img width="1254" height="1254" alt="4cee060e-179b-4c24-9b40-0a5e25b686dd" src="https://github.com/user-attachments/assets/e6944160-56b4-4e34-81b4-61a360bc5adb" />
# PSX-Hub 1.5.0

PSX-Hub is a Windows desktop companion for PlayStation services. Remote Play runs inside the PSX-Hub window: the Chiaki-NG session engine is compiled to WebAssembly and the video is rendered directly in PSX-Hub's stream canvas. There is no separate Chiaki desktop window.

## Run

Extract the release ZIP to a writable folder and launch `PSX-Hub.exe`. On first use, sign in on **My PlayStation**. The Store and Recently Purchased library share the same saved browser session. PSX-Hub attempts to read the Online ID and avatar from PlayStation's signed-in page and caches those display details locally; PlayStation may not expose those fields consistently on every account page.

Open **Remote Play** to add or discover a console, complete its one-time pairing PIN flow, and connect. PSX-Hub draws the video stream in its own canvas and supplies the stream controls. Alt+F4 closes the app and its local stream proxy. Enable Remote Play on the PS4/PS5. The first Windows Firewall prompt may ask about local network access; allow access only on trusted private networks if needed.

The bundled client supports LAN and manual IPv4 connectivity. PSN hole-punching is not supported. The protocol and session implementation are based on Chiaki-NG and its AGPL-licensed source.

## Release contents and source

The `app/` folder contains the portable PSX-Hub application and the bundled stream engine. The `source/` folder contains the hub source, the Chiaki-NG WebAssembly source snapshot, build metadata, and third-party notices.

To rebuild the hub, install Node.js LTS and run `npm install`, then run `npm run dist`. The Chiaki-NG engine source snapshot is included in `source/chiaki-ng-wasm-source.zip`; its prebuilt WebAssembly files are included in `source/remote-play-runtime/`.

## Data and privacy

The PlayStation web session, cached profile display details, Remote Play console registrations, and settings are stored locally in the current Windows user's application data. PSX-Hub does not request or save PlayStation passwords.

## License

PSX-Hub is licensed under AGPL-3.0-only. The Remote Play engine is based on the separately licensed Chiaki-NG project; see `THIRD-PARTY-NOTICES.md`, `licenses/`, and `source/chiaki-ng-wasm-source.zip`. Neither project is endorsed or certified by Sony Interactive Entertainment.
