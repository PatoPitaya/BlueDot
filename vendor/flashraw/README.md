# FlashRaw runtime

BlueDot bundles the browser runtime from FlashRaw 0.6.0 for local RAW decoding.
Only the single-threaded browser worker and its SIMD/scalar WebAssembly modules are included.

- Upstream: https://github.com/ybouane/flashraw
- Package: https://www.npmjs.com/package/flashraw
- License: MIT OR Apache-2.0 (see `LICENSE-MIT` and `LICENSE-APACHE`)

The runtime is loaded on demand when a RAW file is opened, so normal photo and video use does
not download the WebAssembly decoder. Decoding runs in a Web Worker and works without sending
the photo to a server.
