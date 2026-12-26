# Independent offline visual and accessibility QA
Test-only tools, not shipped in the runtime `dist/`. Synthetic fixtures only. Do not copy real store/project files to this runner.

## Run
With Python Playwright 1.56.0 and compatible Chromium installed:
```sh
python run_browser.py --out /tmp/qa-evidence
python vendor_inventory.py > /tmp/qa-vendor-inventory.json
```
For a distribution with no checked-in axe files, obtain the exact public package without npm lifecycle scripts and install only verified allowlisted files:
```sh
npm pack axe-core@4.10.3 --ignore-scripts
python install_axe.py axe-core-4.10.3.tgz
```
Installer checks SHA-512 registry SRI and SHA-256 of executable asset. Unmodified package files and upstream licenses/source reference included; MPL-2.0. No production dependency, CDN or network requests by tested app except blocked requests. Blocked hostname evidence is recorded, never full URLs with parameters.

Browser captures 1366/1024/390 CSS pixels, stable locale/timezone/reduced motion, checks horizontal page overflow and scoped presentation overflow, SVG geometry/viewBox/nonfinite attributes, alpha title, 2D and actual 3D renderer marker. New City: synthetic demo passport, missing sales and costs and RSO remain null; view doesn't alter model. Eurasia: empty shop and a synthetic four-item plan; view doesn't alter model. Canvas or SVG fallback is distinguished from WebGL; neither a nonempty canvas nor a screenshot guarantees no artifacts. Accessibility tests run axe WCAG A/AA tagged rules on selected screens and validate detector against intentionally unnamed button; reports pass/violation/incomplete/inapplicable IDs and counts. Findings are advisory by default, not hidden. `--strict-accessibility` requires asset and zero detected violations. Axe absent is explicitly not-run, not a pass. Not regulatory compliance.

PNG evidence is capture-only by default. Human must review images in their target environment, explicitly add `"human_reviewed":true` to approved report.json and preserve PNG files in a separate directory. Then run `python run_browser.py --out /tmp/new-evidence --baseline /path/to/approved-evidence`. Exact SHA matching of viewport and scene captures is deliberately strict and needs matching browser/OS/font/renderer environment. Do not auto-update approved reference. Animated WebGL may differ by driver; investigate before acceptance. Review all screens and manual keyboard/focus behavior, not just automated rules.

Inventory is SHA256 and byte size for actual files under dist/vendor and nearby license/notice evidence; it does not guess ownership/transitive dependencies. It neither scans secrets nor is a complete SBOM or a vulnerability/compliance attestation. Include OS/container components separately when creating a formal SBOM. No existing pipeline modified.

Verified with headless Chromium 131.0.6778.0: both suites exited 0 in advisory mode, all 15 viewport screenshots and 12 separate scene screenshots captured at the three requested widths, no horizontal overflow, no JavaScript page exceptions or external-host requests. EVA used Canvas compatibility; NG used SVG presentation fallback. First run found one serious prohibited aria attribute (EV) and three serious nodes (NG, scroll focus and color contrast). Those issues were fixed; repeated Chromium run returned zero detected violations on four tested screens. Each screen still has two incomplete rule IDs (aria-prohibited-attr and color-contrast) requiring human review. No accessibility certification is claimed. Approved baseline and WebGL not verified. Screenshots are evidence, not a visual pass. Before using as a blocking CI gate, rerun with the CI-pinned Chromium and review any findings.

## Independent next-release suite

`python release87_browser.py --out /tmp/qa-synthetic-release` exercises the additional release-specific workflow in a fresh browser, saving only synthetic screenshots and test results. Set CHROME_EXECUTABLE for a compatible executable. 

The optional `--swiftshader` argument to run_browser.py requires an actual WebGL rendering path; passed on Chromium 131.0.6778.0 with SwiftShader software rendering from a separately verified test-only package. This is not hardware GPU or FPS verification. Final strict-accessibility inherited suite reports both projects passed; violations were zero on the four sampled screens, manual review remains for incomplete axe rules. New release-specific suites passed with zero detected axe violations on tested new compare/solar screens; a human-approved baseline remains unavailable.
Release87 suite: three distinct fixed-height 5-floor typologies, eleven rows of selected-base comparison, independent delta arithmetic and separate-line rendering, unavailable sales/cost/RSO kept null, solar night/morning/afternoon/noon snapshots, unchanged daily calculation, stale-date invalidation. Static XML import independently tested with local-only intercept and no upload. No regulatory insolation or approved normative compliance claim.
