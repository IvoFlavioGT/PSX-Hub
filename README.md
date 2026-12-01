# PSX-Hub

PSX-Hub is an unofficial Windows desktop companion for PlayStation services. It unifies web-based PlayStation features and local Remote Play streaming inside a single window—the Chiaki-NG session engine is compiled to WebAssembly and renders video directly onto PSX-Hub's stream canvas, eliminating the need for a separate Chiaki desktop window.

 Disclaimer & Project Status: PSX-Hub is an independent hobby project built purely for fun. It is currently in a very early stage of development, so please keep in mind that you may run into bugs, incomplete features, or rough edges. This project is not affiliated with, endorsed by, or certified by Sony Interactive Entertainment.

# AI Usage

This project was vibe coded using AI tools. Please expect occasional quirks, rough edges, or unconventional code patterns while the project evolves.

# Features

Unified Web Session: Sign in once on My PlayStation to share the same persistent browser session across the PlayStation Store and Recently Purchased game library.

Local Profile Header: Automatically attempts to read your Online ID and avatar from your signed-in PlayStation page and caches those display details locally (availability may vary depending on PlayStation's account page layout).

Embedded Remote Play: Add or discover your PS4/PS5, complete the one-time pairing PIN flow, and stream directly inside PSX-Hub's own canvas with integrated stream controls.

LAN & Direct IPv4 Support: Built on the Chiaki-NG protocol for low-latency local network and manual IPv4 streaming (PSN hole-punching is not supported).

# Getting Started

Extract & Launch: Extract the release ZIP to a writable folder on your PC and run PSX-Hub.exe.

Sign In: On first launch, open My PlayStation and sign in to your account so your session carries over to the Store and Library tabs.

Prepare Your Console: Make sure Remote Play is enabled in your PS4 or PS5 system settings.

Connect: Open the Remote Play tab in PSX-Hub to discover or add your console, complete the one-time PIN pairing flow, and start streaming.

Firewall Prompt: On first launch, Windows Firewall may ask for local network access—allow access only on trusted private networks.

Exiting: Pressing Alt + F4 cleanly closes PSX-Hub along with its local stream proxy.

Release Contents & Building From Source

app/ — Contains the portable PSX-Hub application and the bundled stream runtime.

source/ — Contains the hub application source code, the Chiaki-NG WebAssembly source snapshot (source/chiaki-ng-wasm-source.zip), prebuilt WebAssembly runtime files (source/remote-play-runtime/), build metadata, and third-party notices.

# Rebuild Instructions

Install Node.js LTS.

Open a terminal in the project root and install dependencies:

npm install


Build the Windows distribution package:

npm run dist


# Data & Privacy

All PlayStation browser session cookies, cached profile display details (Online ID and avatar), Remote Play console registrations, and app settings are stored locally inside the current Windows user's application data directory. PSX-Hub never requests, intercepts, or saves PlayStation passwords.

# License & Third-Party Notices

PSX-Hub is licensed under AGPL-3.0-only.

The Remote Play engine is based on the separately licensed [Chiaki]([URL](https://github.com/CSystem77/Chiaki-NG-Web#modifications-vs-stock-chiaki-ng) Chiaki) project and its AGPL-licensed source.

Refer to THIRD-PARTY-NOTICES.md, the licenses/ directory, and source/chiaki-ng-wasm-source.zip for full license texts and source archives.

## Credits

* **~thestr4ng3r** — Original [Chiaki](https://github.com/thestr4ng3r/chiaki)
* **streetpea** — [chiaki-ng](https://github.com/streetpea/chiaki-ng)
* **CSystem** — [Chiaki-NG Web Edition](https://chiaki.csphere.fr)
