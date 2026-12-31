# KROM

> Everything else is a *filter.*

Extract clean, skin-tone-safe **`.cube` 3D LUTs** (`17³` / `33³` / `65³`) and shareable **Color DNA cards** (`5:7` / `4:5` / `9:16` PNG) from any film still or reference frame — 100% in your browser. Zero uploads, zero logins.

**Live:** [krom.works](https://krom.works)

## What It Does

- **Standard Mode:** Drop a reference still, tune strength, keep skin tones protected, and export a ready-to-use `.cube` LUT.
- **Pro Mode:** Match a reference still directly against your own footage frame with input profile decoding (`Rec.709`, `S-Log3`, `C-Log`, `V-Log`, `Flat`), live before/after wipe, and an RGB Parade scope.
- **Color DNA Card:** Generates a dynamic poster card from the frame's own palette (no hardcoded colors) and exports high-res PNGs straight from `<canvas>`.
- **Timeline Guides:** Step-by-step `.cube` loading paths for DaVinci Resolve, Premiere Pro, Final Cut Pro, CapCut, and After Effects.

## Stack

- React + TypeScript + Vite
- Tailwind CSS v4 + Motion + Lenis
- Pure client-side Canvas & color pipeline (no backend required)

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npx tsc -b && npm run build
```

## Links

- **Site:** [krom.works](https://krom.works)
- **Instagram:** [@krom.biz](https://www.instagram.com/krom.biz/)
- **X:** [@hey_Ariesx](https://x.com/hey_Ariesx)
- **Contact:** creator@krom.works

## License

[GNU AGPLv3](./LICENSE) © 2026 Abhijeet Chaudhary

*The `KROM` name, tagline, and gothic `K` mark are not granted under this code license.*
