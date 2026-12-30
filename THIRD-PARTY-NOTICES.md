# Components and media

## Runtime

The offline editor and Shard Relay include Three.js 0.186.1. The renderer and its rounded box geometry are distributed under the MIT license reproduced below and in each page. The portable kit and skill expect the game's Three.js instance. The editor and game do not download a renderer at runtime.

## Build and verification

The lockfile records the exact dependency versions and package integrity values. esbuild 0.28.2 (MIT) bundles the code. Playwright 1.62.1 (Apache-2.0) drives local verification. The release excludes the dependency installation tree, browser binaries and package caches. Font stacks use fonts available on the device.

## Project assets

The local asset sources are the infinity outline in `FEEL-Lab/infinity.svg`, icon paths in `icons.js`, procedural geometry and painted textures in the scene modules, and synthesized effects in `sound.js`, `audio-effects.js`, `audio-synthesis.js`, `car-audio.js`, `truck-audio.js` and `firearm-audio.js`. The silent WebM in `video.js` is a fixed recording of the pattern drawn by `make-clip.cjs`. Recording it again may change its encoded bytes. Games may supply their own assets at integration time.

## Three.js notice

The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
