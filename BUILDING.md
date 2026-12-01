# Rebuilding PSX-Hub 1.5.0

1. Install Node.js LTS and run `npm install`.
2. Extract `source/remote-play-runtime/` into `remote/psx-remote-runtime/` in the project root (the folder should contain `server.mjs`, `chiaki.wasm`, and `chiaki.js`).
3. Run `npm run dist` to build the Windows portable app.

`source/chiaki-ng-wasm-source.zip` is the corresponding open-source Chiaki-NG/WebAssembly source snapshot. The app bundle uses the supplied prebuilt WebAssembly runtime; rebuilding that engine from source additionally requires the documented Emscripten toolchain in the source archive.
