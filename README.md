# myPDF

Free, private PDF tools that run in your browser.

**Live:** https://mypdf.useful-indeed.com

myPDF is a set of PDF tools that work entirely on your device. Convert PDFs to Word or plain text; turn Word, Excel, PowerPoint and image files into PDFs; merge, split, organize, compress and number pages; add a watermark; sign documents with a drawn, typed or uploaded signature; and protect a PDF with a password (or unlock one you know the password to). Every step happens in your browser, so your documents are never uploaded to a server.

## How to use

1. Pick a tool from the grouped list: Convert to PDF, Convert from PDF, Organize, or Edit & sign.
2. Drop your file in, or tap to choose it from your device.
3. Adjust the options and check the preview, if the tool shows one.
4. Download the result. Nothing is uploaded at any step.

## Libraries

Protect / Unlock use qpdf compiled to WebAssembly (lib/qpdf.js, lib/qpdf-wasm.js; licence in lib/qpdf-wasm-LICENSE.txt). The wasm is inlined as base64 so the page also works when opened from a folder.

## Privacy

Everything runs in your browser. Your browser's local storage keeps your light/dark theme choice and the small activity counters shown on the page. They stay on your device and you can clear them anytime in your browser settings.

Part of [useful-indeed](https://useful-indeed.com) — a growing shelf of small, free web tools.

© 2026 useful-indeed. All rights reserved.
