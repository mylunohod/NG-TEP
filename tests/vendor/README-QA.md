# Test-only vendor, 0.83

- **fast-check 4.7.0** — upstream https://github.com/dubzzz/fast-check — MIT, Nicolas DUBIEN. Exact unmodified CommonJS bundle `lib/cjs/fast-check.js` copied as `fast-check.cjs`; see accompanying original LICENSE and README.
- **pure-rand 8.4.2** — upstream https://github.com/dubzzz/pure-rand — MIT, Nicolas DUBIEN. Original CommonJS package metadata, source and license in the tiny local `node_modules/pure-rand` directory. ESM tree was omitted because the QA harness runs CommonJS; no package installation or lifecycle script is executed.

These exact bytes came from the existing authorized local QA package of the other project, not from a freshly downloaded upstream release. `SHA256SUMS` pins the copied source bytes and is checked before running the property suite. Dependency versions are intentionally not upgraded automatically. This is **not** a production dependency; Docker copies neither these test files nor any local package tree. No corporate input or secret belongs here.
