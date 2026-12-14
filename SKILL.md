---
name: abtest-checkout-extension
description: Build a Shopify checkout extension (Checkout UI extension or Shopify Function) that only runs for A/B test visitors, gated by a cart attribute or line item properties (chosen per ticket after analysing the test) that the A/B test JS writes to the cart. Gated, step-by-step - task summary, A/B test (storefront changes via shadow-drip's /new-abtest, then attribute code) + browser QA, extension type + plan, build in <TICKET>-extension-app, local run + QA, handoff (GraphQL activation for functions / checkout-editor block instructions for UI). Stops for the user's approval after every step. Use when the user gives a ticket (e.g. BOD-398, BOD-701) that needs an image/text in checkout, or hiding/renaming/reordering shipping or payment methods, only for an A/B test variation.
argument-hint: <ticket key or URL> [store / test details]
---

# A/B test → cart attribute → checkout extension

Checkout cannot run A/B test JS. So the test runs on the storefront, writes a **cart attribute** to the cart, and the checkout extension reads that attribute: attribute present → the extension works; no attribute → it shows nothing / changes nothing.

```
Storefront (A/B tool JS)  --/cart/update.js-->  cart.attributes { "_bod-398": "true", "_bod-398_device_type": "mobile" }
                                                        |
Checkout UI extension (useAttributes)  <----------------+---->  Shopify Function (input query: cart.attribute(key:))
```

## Golden rules
- **Gated steps.** Do ONE step, write its document, show a short summary, and **STOP**. Continue only after the user approves. Never skip ahead (no extension code before the A/B test attribute is QA'd and approved).
- **No attribute = no effect.** Every extension must return `null` (UI) or no operations (function) when the attribute is missing or not `"true"`. The control group and every non-test customer must see the normal checkout.
- **Never deploy - the user always deploys.** Never run `shopify app deploy` or `shopify app release`, even if asked mid-flow or if it looks like the next logical step. When everything is QA'd, tell the user it is ready for them to deploy and stop.
- **Never** release an app version, install the app on a live store, run activation mutations on a live store, or publish/save anything in the A/B testing tool without explicit approval for that specific action.
- **A/B tool is read-only** unless the user says otherwise. Run test code from the browser console/javascript tool, not by saving it in the tool.
- **Naming (every test):** no ticket key in anything inside the app. Extension folder, `handle`, `name` and `package.json` `name` = feature only, kebab-case (`trust-list`, `trust-elements`). The ticket key appears only in the app folder `<WORK_DIR>\<TICKET>-extension-app\` and the ticket docs folder. See Step 4.
- **Log every change as you go.** Each time a file or folder is created, changed, renamed, moved or deleted, or something is created/changed in a store (Shopify Files upload, function activation, checkout editor block, app install), add a row to `<WORK_DIR>\<TICKET>\changes-log.md`: `| when | full path / store + place | action (created/changed/renamed old→new/moved/deleted/uploaded/activated) | why |`. Never rely on memory at the end.
- Explain in plain language: *what* and *why*, not only code.
- Check current shopify.dev docs when unsure (API versions, targets, components change). Use the `shopify-functions` skill for function work.

## Stores
- **Development store (all testing):** `drip-dev-eho-store` - admin `https://admin.shopify.com/store/drip-dev-eho-store`, storefront `drip-dev-eho-store.myshopify.com`, storefront password `<ask your lead>` (enter it on the `/password` page). Claude may test here freely: A/B test code in the storefront console, `shopify app dev`, checkout runs, activation mutations, checkout editor.
- **Client store (real):** only after everything passes on the dev store AND the user approves. Then the same app/extension is given to the client store (deploy, install, activate, place block) - each live action needs its own approval.

## Locations
**Path placeholders** (resolve them at the start of every run, before Step 1):
- `<WORK_DIR>` = the user's Shopify work folder, which holds ticket folders and extension apps. Use the current working directory if it is that folder (it contains ticket folders like `ABC-123\` or `*-extension-app\`). Otherwise ask the user once. Write the resolved path at the top of `01-task-summary.md`.
- `<SHADOW_REPO>` = the user's clone of `shadow-drip-experiments`. Look for it in common places (current directory, its parent, `%USERPROFILE%\Desktop`, `%USERPROFILE%\OneDrive\Desktop`, `%USERPROFILE%\Documents`). If it isn't found, ask the user (see below).

- **A/B test code: in `<SHADOW_REPO>`** (esbuild framework; read its `CLAUDE.md`, `.claude/rules/experiment-structure.md` and `.claude/rules/code-standards.md` first and follow them).
  - **Check it exists first** (folder present with `package.json` and `template/default/`). If it doesn't exist, or it isn't on this machine, **don't guess and don't create one. Ask the user which folder the A/B test should be built in**, then wait. In a user-given folder: follow that folder's own structure and rules if it has any. Otherwise write plain files `<folder>\<TICKET>\<VAR>\index.js` (+ control) with the helpers inlined like `templates/abtest-variation.js`, and QA by injecting that file. Note the chosen folder in `02-abtest-attribute.md` and the final report.
  - Scaffold: `npm start -- --client="<Client>" --exp="<TICKET>" --var="<VAR>"`. This copies `template/default/` to `src/<Client>/<TICKET>/<VAR>/` (`index.js`, `info.js`, `scss/`) and starts the dev server. The client folder name must match the existing one in `src/` and `process/siteLinks.js` (e.g. `Bodenglueck`).
  - Imports come from `../../../../utils/common.js` (`q`, `qq`, `poll`, `insert`, `mutationObserver`…). `info.js` holds `ID`, `VAR`, `expLog`. Don't copy helpers into the test.
  - Build output (auto-rebuilt on save): `src/<Client>/<TICKET>/<VAR>/build/<TICKET>_<VAR>.js`. This file is what goes into the A/B tool and what gets injected for QA.
  - **Don't stop dev servers** (the repo's rule: never `npm run stop` / `stop:all` during the work; other experiments may be running). Never run `npm run build` either, because the build updates on save.
  - `dev-doc.md` must exist in `src/<Client>/<TICKET>/<VAR>/` **before** any code is written there (the repo's hook blocks writes otherwise).
  - **Storefront parts of the test use the repo's own workflow: `/new-abtest`** (`<SHADOW_REPO>\.claude\commands\new-abtest.md`) with its skills (`ticket-analyzer`, `figma-design-extract`, `browser-inspect`, `style-checker`, `playwright-cli`, `js`, `scss`, `website-info`) and agents (`experiment-builder`, `code-reviewer`). See Step 2A. If this session was not started inside `<SHADOW_REPO>`, those skills/agents aren't loaded: read the files under `<SHADOW_REPO>\.claude\` and follow them directly (spawn a general-purpose agent with `agents\experiment-builder.md` as its instructions, run npm commands from `<SHADOW_REPO>`). Even better: tell the user they can start a second Claude Code in `<SHADOW_REPO>` and run `/new-abtest <TICKET>` there, then come back.
  - The attribute part (Step 2B) is always written by this skill, in the same variation `index.js`.
- Ticket folder: `<WORK_DIR>\<TICKET>\` (create it). Step documents:
  `01-task-summary.md`, `02-abtest-attribute.md`, `03-extension-plan.md`, `05-qa.md`, `06-handoff.md`, `07-final-report.md`, plus `changes-log.md` (running log) and `images\` (extracted SVGs).
- Extension app: `<WORK_DIR>\<TICKET>-extension-app\` (separate folder).
- Templates next to this file: `templates/abtest-variation.js`, `templates/abtest-control.js`, `templates/checkout-ui-gate.jsx`, `templates/function-gate.md`.
- Finished examples to learn from:
  - A/B test JS: the BOD-398 variation (same shape as `templates/abtest-variation.js`).
  - Checkout UI, image by device: `<WORK_DIR>\BOD-398-extensions-checkout-ui\bod-checkout-header\extensions\bod-checkout-header-drip\src\Checkout.jsx`
  - Function, payment reorder: `<WORK_DIR>\BOD-701 shopify function extensions\bod-drip-payment-re-order\extensions\payment-reorder\src\`
  - Function, hide/reorder payment: `<WORK_DIR>\GGL extension to hide payment method\ggl-drip\extensions\reorder-payment-method\`
  - Checkout UI, image gated by A/B attribute + device: `BOD-701 …\extensions\checkout-100-days\`, `…\n-chste-schritte-module\`
  - Checkout UI, text gated by A/B attribute + country: `<WORK_DIR>\POP-139 extentions\show-estimated-delivery-time\extensions\checkout-ui-show-delivery-time\src\Checkout.jsx`
  - Checkout UI, variation hides something: `<WORK_DIR>\STU-105 extension review nuggets\stur-drip\extensions\review-nuggets\src\Checkout.jsx`
  - Checkout UI, country only (no test): `GGL …\extensions\eu-legal-gaurantee-lebel\`
  - Cart Transform price test (line item property): `POP-478 …\kleeks-drip-price-update\`, `POP-519 extensions\Popeia_Drip_Price_update\`, `CHE-435-price extension\cherries-drip\`
  - Cart Transform free gift with A/B bucket attribute + theme app extension: `<WORK_DIR>\POP-734-extension\`

## Lessons from the existing extensions (read before Step 2)
- **One key, copied exactly.** The A/B test JS and the extension must use the *same* strings. BOD-701's `checkout-100-days` checks `asp_922` but `_asp-922_device_type`, and `n-chste-schritte-module` checks `bod_722` but `_bod-722_device_type`: two different formats in one test. Define `const ATTR = "_<ticket>"` once and derive the device key from it (`${ATTR}_device_type`). In QA, copy the keys straight out of `/cart.js`, never retype them.
- **The variation can also remove something.** STU-105: attribute `"true"` → show only a divider instead of the review nuggets. So the gate means "attribute present → variation behaviour", which may be showing, hiding or changing something. Write that down in the summary.
- **Hooks before any early return** (UI). STU-105 returns before its `useEffect`, which breaks the rules of hooks. Call every `use…()` first, then `if (!inTest) return null;`.
- **Image house style** (BOD-701 / GGL): `<s-query-container><s-stack justifyContent="center" alignItems="center" paddingBlockStart="base"><s-image src inlineSize="fill" aspectRatio="W/H" objectFit="contain" alt/></s-stack></s-query-container>`. Separate desktop/mobile images with their own `aspectRatio` when the device attribute is used. Images are SVG/PNG uploaded to the client's Shopify Files (`cdn.shopify.com/s/files/...`). Use the dev store's URL during testing and swap it for the client's URL before release.
- **Country in UI:** `shopify.shippingAddress?.value?.countryCode || shopify.localization.country?.value?.isoCode` (GGL). `useShippingAddress()` throws without protected customer data, so subscribe to `shopify.shippingAddress` instead (ASMC product-exclusion).
- **Country/currency in functions:** `localization { country { isoCode } }` and `cost.amountPerQuantity.currencyCode` in the input query (CHE-435, POP-519).
- **Payment/shipping method names:** prefer the GGL style: case-insensitive name *fragments* (all languages, e.g. `"kreditkarte"`, `"credit card"`) plus `console.log` of the real names. Exact names (BOD-701) break when checkout translates them.
- **Texts:** prefer `locales/*.json` + `shopify.i18n.translate()` (ASMC) over hard-coded German strings (POP-139), unless the ticket is single-language.
- **Price tests are a 3rd category:** Cart Transform `cart.transform.run` with `lineUpdate.price.adjustment.fixedPricePerUnit`, gated by a **line item property** (`cart.lines.attribute(key: "_POP-478")`) set by the A/B test when adding to cart, plus a country/currency gate (POP-478, POP-519, CHE-435). Activation is `cartTransformCreate(functionId:)`.
- **Express checkout / old carts:** buy-now and express buttons can skip the storefront JS, so the attribute is missing → the extension correctly does nothing (POP-734 note). Mention this in QA and risks.
- **Function code style:** `// @ts-check` + JSDoc typedefs from `../generated/api`, `const NO_CHANGES = { operations: [] }`, aliases for several attributes (`bucket: attribute(key: "_fg_bucket")`), export name matching `export` in the toml (newer: `cartPaymentMethodsTransformRun` / `cartTransformRun`; older apps: `run`).
- **API versions in use:** UI 2026-01 to 2026-07, functions 2026-04 to 2026-07. Use the newest one the existing app already uses.

---

## Step 1 - Understand the task (no code)
1. Read the ticket (Jira via Chrome or Atlassian connector, or what the user pastes): description, acceptance criteria, designs/images, texts and languages, markets/countries, devices, due date, linked tickets.
2. Write `01-task-summary.md`:
   - Goal (1-2 sentences, business language)
   - Hypothesis / what the variation changes vs. control
   - **Storefront changes in the A/B test (outside checkout)**: everything the ticket changes on the shop itself (PDP, PLP, cart drawer, cart page, header, popups…), as a list per variation, or "none, the test only sets the attribute". These are built in Step 2A with `/new-abtest`.
   - What the customer sees in checkout, and where (header, above payment, below shipping…)
   - Conditions: device (mobile/desktop), country/market, language, cart contents, customer type
   - What must not break (other payment/shipping methods, existing checkout apps, control group)
   - **Design decision** (see "Design" below): built with components, or images (1 or 2), with the reason and the image request
   - **Test analysis → carrier decision** (see table below): cart attribute, line item property, or both, with the reason
   - Out of scope, due date, open questions
3. Show the summary. **STOP - wait for approval** (including the carrier decision).

### Design: exact Figma, or images (UI extensions only)
The result must look **exactly** like the Figma design. Figma is the visual source of truth.
1. Get the design from the ticket's Figma link (Figma MCP: `create_session`, then load the `/figma-design-to-code` skill before `get_design_context`; use `get_screenshot` for the reference). Check whether there are separate **desktop and mobile** frames and whether they differ.
2. Check whether checkout UI components can build it **exactly**. Checkout UI has no custom CSS, no custom fonts and no arbitrary colours, only the branding tones (`tone`, `color`), fixed spacing tokens and fixed text sizes. Compare every element: font, size, weight, colour, background, border/radius, icon, spacing, layout.
   - Every element matches with `s-text`, `s-stack`, `s-box`, `s-icon`, `s-badge`… → build it with components (texts translatable, crisp at every width).
   - First decide: **is the section static?** Static means the content is the same for every customer and never changes at runtime (fixed text, icons, badges, trust bar). **Dynamic** means it shows runtime data: prices, totals, dates (e.g. POP-139 delivery dates), countdowns, cart/product names, free-shipping progress, customer data, per-market values, or interaction (buttons, links, toggles).
   - **Dynamic** section that can't match Figma exactly → **no image** (an image can't show changing data). **Tell the user clearly, before building**: "This section is dynamic, so it can't be an image, and the exact Figma design is not possible in checkout." Then list each part that differs, why, and what will be used instead (e.g. "font X isn't available in checkout → the checkout's body font", "colour #… → closest tone `accent`"). **STOP and wait for approval** of these deviations. Build only after the user says OK. Repeat the deviation list in the QA document and the final report.
   - **Static** section where anything can't match exactly (custom font, brand colour, gradient, illustration, special layout) → **don't approximate. Use an image, extracted as SVG from Figma**. If the static text must be translated for several languages, one image per language is needed, so mention that and ask whether that's acceptable:
     - **Tell the user clearly first**: "The exact design can't be built with checkout components because …" and list each element that can't match (e.g. "font X isn't available in checkout", "colour #… isn't a checkout branding tone"). Then say an image is needed instead.
     - Desktop and mobile designs differ → extract **2 SVGs** (desktop frame + mobile frame). The device attribute (`_<ticket>_device_type`) is then needed.
     - Same design on both → extract **1 SVG**. No device attribute is needed for the design.
     - How to extract: export the Figma frame/node as **SVG with text outlined** (Figma MCP `use_figma` → `node.exportAsync({ format: 'SVG', svgOutlineText: true })`, or `download_assets`), because custom fonts don't load inside an SVG shown as `<img>`. Save to `<WORK_DIR>\<TICKET>\images\<ticket>-desktop.svg` / `-mobile.svg` (or `<ticket>.svg`). Record each frame's width/height for `aspectRatio`.
     - Check the SVG: open it in the browser and compare it with the Figma screenshot (text outlined, nothing missing or blurry, size reasonable - embedded bitmaps can make it heavy). If export fails or the SVG doesn't look right, **ask the user for the image(s)** (same rule: 2 if desktop/mobile differ, else 1).
     - Upload the SVG(s) to Shopify Files: the dev store for testing, the client store for release (the user does the client store upload, or approves it). Use the resulting `cdn.shopify.com` URL in the extension.
3. **Position: same place as in Figma, per device.** Look at the desktop and the mobile frame separately and write down exactly where the section sits in each: which checkout step (information / shipping / payment / thank you), and which area and neighbour (e.g. "header, below logo", "order summary, directly below Gesamt/Total", "main column, above the pay button", "below the shipping methods", "footer").
   - Map each position to a target: a **static target** if one exists for that exact spot (e.g. `purchase.checkout.header.render-after`, `purchase.checkout.reductions.render-after`, `purchase.checkout.shipping-option-list.render-after`, `purchase.checkout.actions.render-before`, `purchase.checkout.footer.render-after`). Otherwise use a **block** `purchase.checkout.block.render` placed in the checkout editor at that spot. Check shopify.dev for the current target list.
   - **Positions differ between desktop and mobile** → build each position separately: one target/extension per position (an extension can have only one `purchase.checkout.block.render`, so a second block position needs its own extension). Each one renders **only for its device** (device attribute), so the section never appears twice or in the wrong place. Remember that on mobile the order summary is collapsed, so something placed in the order summary is hidden on mobile. That's why mobile often needs a main-column position (SEE-402: desktop list below Total, mobile list above the pay button).
   - Same position on both → one target, with no device split needed for the position.
   - Note: the dev preview (`?dev=`) also renders blocks at default spots. Judge the position only in the real checkout after the block is placed in the editor.
4. Put the result in the summary: position per device → target, then static or dynamic, then "components", "components with approved deviations" or "SVG image (1 / 2)", with the list of elements that can't be built exactly and the extracted file paths. Show the user the explanation and the SVG(s) and **wait for approval** before using them.

### How to choose the carrier (decide from the ticket, never by habit)
| The test changes… | Carrier | Why | Examples |
|---|---|---|---|
| The whole checkout for this visitor: image/text/banner, hide/rename/reorder payment or shipping | **Cart attribute** `_<ticket>` (+ `_<ticket>_device_type` etc. if needed) | One flag for the whole cart. Set any time via `/cart/update.js`, read by `useAttributes()` / `cart.attribute(key:)` | BOD-398, BOD-701, POP-139, STU-105 |
| Something per product/line: price, gift line, a badge or text on specific line items, a per-product value | **Line item property** `_<ticket>` = value on each affected line | Each line carries its own value. The function reads `cart.lines.attribute(key:)`; UI reads `line.attributes` (e.g. target `purchase.checkout.cart-line-item.render-after`) | POP-478, POP-519, CHE-435, POP-734 gift lines |
| Both a visitor-level switch and per-line data | **Both** (attribute = bucket, properties = line data) | Attribute gates, properties carry the details | POP-734 (`_fg_bucket` + `_fg_gift`) |

Line item property notes (when chosen):
- Set it **when the product is added**: a hidden input `properties[_<ticket>]` in the product form, or `properties` in `/cart/add.js`. Hook the theme's add-to-cart (product form, quick add, upsells) and list every add-to-cart path in the summary.
- Lines already in the cart don't have it. Changing them needs `/cart/change.js` with the line `key` and the **full** properties object, because it replaces all properties. A line with different properties becomes a separate line in the cart.
- Properties starting with `_` are hidden in the theme cart and checkout, but they show on the order. Check this is OK with the client.
- Control: add-to-cart without the property. Cleanup: stopping the test leaves existing lines unchanged. Say so in the risks.
- The value can be `"true"` or data (a price, a ticket variant like `POP-518`). Define the allowed values in the summary.

## Step 2 - The actual A/B test first (2A), then the attribute / line item property that connects it to the extension (2B)
Order is fixed: **2A first: build the actual A/B test** (everything the test does on the shop), get it QA'd and approved. **Only then 2B: add the cart attribute or line item property** that connects the test to the checkout extension. Never start 2B before 2A is approved. Both go into the same variation folder `src/<Client>/<TICKET>/<VAR>/` in `<SHADOW_REPO>`, so the A/B tool gets one built file per variation.

### 2A - Build the actual A/B test with `/new-abtest`
Skip only when Step 1 found that the test does nothing on the shop except set the marker, and the user confirmed that. Otherwise:
1. Run the repo's `/new-abtest <TICKET>` workflow (see Locations for how to run it from outside the repo) for the actual test (everything outside checkout): Phase 1 (ticket-analyzer → AC, figma-design-extract → design specs, browser-inspect → inspect + build brief), Phase 2 (experiment-builder agent + design-spec audit + code audit), Phase 3 (QA with Playwright CLI + style-checker), Phase 4 (fixes). Its files land in `.temp-test-knowledge/<TICKET>/` and `src/<Client>/<TICKET>/<VAR>/dev-doc.md`.
2. Tell the builder the checkout part is **out of its scope**: in its AC/build brief, mark "cart attribute / checkout extension: handled separately by abtest-checkout-extension Step 2B". This keeps it from writing a half attribute solution.
3. Keep this skill's gates on top of its own: no fast-path without the user's OK, and **STOP for approval** after its Phase 1 (AC + plan) and after its QA.
4. Storefront QA runs on the **client site** (the QA/preview URLs from the AC), because the changes depend on the client theme. The dev store is only for the attribute and extension part.
5. Note in `02-abtest-attribute.md` what 2A built (files, AC coverage, QA result, link to `dev-doc.md`). **STOP - continue to 2B only when the actual A/B test works and the user approves.**

### 2B - Add the attribute / line item property (connects the test to the extension)
Use the carrier approved in Step 1 (cart attribute or line item property), added on top of the finished 2A code. **Cart attribute** → points 1-4 of 2B below as written. **Line item property** → same flow, but the code injects `properties[_<ticket>]` into every add-to-cart path (variation) and adds nothing (control). QA checks each line in `/cart.js` (`items[].properties`) after adding from the product page, quick add and upsells, plus the quantity change and duplicate-line behaviour from the Step 1 notes.
1. **Design the attributes** from the approved summary. Format (lower-case ticket key, leading `_` so it is treated as internal):
   - Always: `_<ticket>` = `"true"` (e.g. `_bod-398: "true"`).
   - Only if the task needs it, one extra attribute per condition, e.g. `_<ticket>_device_type` (always needed when there are 2 images, desktop/mobile designs differ, or the position differs per device) = `"mobile"|"desktop"` (breakpoint: `window.innerWidth > 768` unless the ticket/theme says otherwise).
   - Do NOT add attributes for things checkout already knows (country, language, cart lines, customer) - the extension reads those directly.
   - Values are always strings.
2. Write the test code **in shadow-drip-experiments** (see Locations; if it's missing, ask the user for the folder first). If 2A already created the variation, **add** the attribute code to its existing `index.js` (own clearly named function, e.g. `setCheckoutAttributes()`, called from the same init; don't rewrite 2A's code) and add a "Checkout attribute" section to its `dev-doc.md`. Otherwise scaffold with `npm run scaffold -- --client="<Client>" --exp="<TICKET>" --var="<VAR>"` (or `npm start -- …`), create `dev-doc.md` first, then write the logic in `src/<Client>/<TICKET>/<VAR>/index.js`, importing from `utils/common.js` and `info.js`. `templates/abtest-variation.js` shows the logic only, because it is a built file (helpers inlined); don't copy its inlined helpers. Control cleanup goes in its own variation folder (ask the user which name/number the A/B tool uses for control, e.g. `0`). Leave `scss/` empty unless the storefront needs visual changes.
   - **Variation**: testInfo + body class, `changeCartJS()` (reads `/cart.js`, skips empty carts, skips if attributes are already correct, else `POST /cart/update.js` with the attributes), re-run when the cart changes (cart drawer MutationObserver like BOD-398, or better the theme's cart event if one exists - check the theme first).
   - **Control** (logic as in `templates/abtest-control.js`): removes the attributes (`""` deletes a cart attribute) so a visitor who was ever in the variation gets the normal checkout.
   - Note: if the A/B tool can't run code in control, say so - then stale attributes are only cleared when the test is stopped (cart attributes live as long as the cart).
3. Write `02-abtest-attribute.md`: attribute table (key → value → when set → when removed → who reads it), the code files, and the QA plan below. Show it. **STOP - wait for approval of attributes + code.**
4. **QA the A/B test in the browser** (after approval; Chrome tools on the dev store `drip-dev-eho-store.myshopify.com` (password `<ask your lead>`); for theme-specific selectors like `cart-drawer`, also check on a client preview theme the user gives):
   - Inject the **built** file `src/<Client>/<TICKET>/<VAR>/build/<TICKET>_<VAR>.js`: read it and run its content with the javascript tool on the dev store page. Re-inject after every rebuild and page reload.
   - Add a product to the cart. Run the variation code. `fetch('/cart.js').then(r=>r.json()).then(c=>c.attributes)` → attributes present with correct values.
   - Empty cart → nothing is written.
   - Run again → no second update request (already-correct check works; Network tab).
   - Mobile width (resize to ≤768) → device value changes to `mobile`; back to desktop → `desktop`.
   - Open/close the cart drawer, change quantity → still correct, **no update loop** (count `/cart/update.js` requests).
   - Other existing cart attributes are kept.
   - Run the control code → attributes removed from `/cart.js`.
   - Go to checkout once with and once without attributes; confirm nothing breaks (the extension doesn't exist yet).
   - If 2A exists: the storefront changes still work with the attribute code added (re-run 2A's key QA checks), and the attribute code doesn't fight 2A's DOM changes (e.g. 2A re-renders the cart drawer → no update loop).
   Record pass/fail with evidence in `02-abtest-attribute.md`. **STOP - only continue when adding AND removing both work and the user approves.**

## Step 3 - Classify the extension + plan
1. Decide the type:
   | Need | Type | Target / API |
   |---|---|---|
   | Show image, text, banner, trust badges, list | Checkout UI extension | e.g. `purchase.checkout.header.render-after`, `purchase.checkout.block.render`, `purchase.checkout.payment-method-list.render-before`, `purchase.checkout.shipping-option-list.render-after`, `purchase.checkout.reductions.render-before` |
   | Hide / rename / reorder **payment** methods | Shopify Function | Payment customization `cart.payment-methods.transform.run` (`paymentMethodHide`, `paymentMethodRename`, `paymentMethodMove`) |
   | Hide / rename / reorder **shipping** methods | Shopify Function | Delivery customization `cart.delivery-options.transform.run` (`deliveryOptionHide`, `deliveryOptionRename`, `deliveryOptionMove`) |
   | Change a product's **price** for the test | Shopify Function (Cart Transform) | `cart.transform.run`, `lineUpdate` price, gated by a line item property (see Lessons) |
   | Remove/act on cart lines in checkout | Checkout UI extension | `applyCartLinesChange` with a processing ref to avoid loops (ASMC free-gift-removal) |
   | Anything else (discounts, validation) | Function - check `shopify-functions` skill | |
   Prefer a static target (fixed spot) when the ticket says where; use `purchase.checkout.block.render` when the merchant should place it in the checkout editor. Check plan limits (Checkout UI in info/shipping/payment steps and Plus-only features; payment customizations limits) on shopify.dev.
2. Plan how the attribute is read:
   - UI: `useAttributes()` from `@shopify/ui-extensions/checkout/preact` (see `templates/checkout-ui-gate.jsx`). Country/language from `shopify.localization`.
   - Function: `cart { attribute(key: "_<ticket>") { value } }` in the input query; one `attribute(key:)` per key, use aliases for several (see `templates/function-gate.md`). Match payment/shipping methods by name - **get the exact names from the real checkout** (they differ per language/market).
3. Write `03-extension-plan.md`: type + target, why, attribute logic table (attributes → result), files to create, assets (images uploaded to Shopify Files → CDN URL; ask the user), texts (locales for all languages), API version (match the newest example app), scopes (`write_payment_customizations` / `write_delivery_customizations` for functions), test cases, release steps, questions.
4. Show it. **STOP - wait for approval.**

## Step 4 - Build the extension app
1. Folder `<WORK_DIR>\<TICKET>-extension-app\`. Scaffolding needs an interactive Shopify login, so ask the user to run (in that folder) `! shopify app init` (choose "Build an extension-only app" or React Router app as they prefer, name `<client>-drip` or as they say), then `! shopify app generate extension` (choose "Checkout UI" / "Payment customization" / "Delivery customization", JavaScript). If the client already has a Drip app (e.g. `BOD - Drip`), ask whether to reuse its `client_id` via `! shopify app config link`.
2. **Naming:** no ticket key inside the app. When generating, answer the extension name prompt with the feature only (e.g. `trust-list`). Then folder `extensions/trust-list/`, `handle = "trust-list"`, `name = "trust-list"`, `package.json` `"name": "trust-list"`. Never `see-402-trust-list` or `"SEE-402 Trust list"`. Cross-extension imports and tsconfig paths use the same names (`../../trust-elements/src/shared.jsx`). To rename later: stop `shopify app dev` first, rename folder + handle + name + package name + every import/tsconfig/doc reference, run `npm install` to refresh the workspace lockfile, restart dev, and check the checkout editor blocks are still placed.
3. Implement exactly the approved plan, copying the style of the example extensions:
   - Gate first: no attribute → `return null` / `{ operations: [] }`.
   - Keep `console.log` lines minimal and meaningful (they show in `shopify app dev` logs).
   - Scopes in `shopify.app.toml`; `api_version` consistent.
4. Checks: `npm run build` / `shopify app build` succeeds; for functions run `npm test` (vitest) with fixtures: attribute missing, attribute `"true"`, wrong value, method names not present.
5. Show file list + summary. **STOP.**

## Step 5 - Run locally + QA
1. Ask the user to run `! shopify app dev` and pick **`drip-dev-eho-store`** (never the client store). For UI extensions open the preview link from the dev console; for functions, activate the function on the dev store first (step 6 mutation via GraphiQL from the dev console - allowed on the dev store).
2. Test matrix in Chrome, write results to `05-qa.md`:
   - Attribute set (run variation code on storefront) → extension visible / methods hidden-renamed-reordered as planned.
   - **Visual check against Figma**: screenshot the checkout at desktop and mobile width and compare it side by side with the Figma frames (spacing, size, alignment, crop). Any difference is a fail.
   - **Position check per device**: on desktop and on mobile, the section sits at exactly the Figma position (same step, same neighbours above and below). It appears only once, and nothing shows at the other device's position. A wrong position is a fail.
   - Attribute removed (control code) → normal checkout, nothing shown or changed.
   - Each device value; each relevant country/language; other payment/shipping methods still work; express checkout; mobile + desktop layout.
   - Function logs in `shopify app dev` / Partner dashboard function runs.
3. Report pass/fail honestly with evidence. **STOP.**

## Step 6 - Handoff (`06-handoff.md`)
- **Function:** activation is a GraphQL Admin mutation, not a checkout editor setting. Document:
  - Get the function: `query { shopifyFunctions(first: 25) { nodes { id title apiType app { title } } } }` (or use `functionHandle` if the API version supports it).
  - Create: `paymentCustomizationCreate(paymentCustomization: { title: "<TICKET> …", enabled: true, functionId: "<id>" })` or `deliveryCustomizationCreate(deliveryCustomization: {…})`; check `userErrors`.
  - Where to run it (Shopify GraphiQL app / `shopify app dev` GraphiQL / app code), how to disable after the test (`…CustomizationUpdate` with `enabled: false` or `…CustomizationDelete`), where it shows in admin (Settings → Payments/Shipping → customizations).
- **Checkout UI:** click-by-click: Settings → Checkout → Customize → choose the checkout (copy/draft first if testing) → page (Information/Shipping/Payment/Thank you) → Add app block (or the static target spot) → select `<extension name>` → set settings → Save. Mention: static targets render automatically once the app version is released; block targets must be placed in the editor.
- Release order (dev store `drip-dev-eho-store` must be fully green first): **the user deploys** the app version themselves (`shopify app deploy`; Claude never runs it) → install the app on the **client store** → activate function / place block there → start the A/B test → verify on live with the variation forced. After the test: stop the A/B test, then remove the block / disable the customization.
- Open risks (method names changing, translations, cart attribute persisting on old carts).

## Step 7 - Final report (after everything is done)
Write `<WORK_DIR>\<TICKET>\07-final-report.md` and show it to the user in full. Sections:
1. **Task** - goal and the variation in 2-3 sentences, with the ticket link.
2. **Decisions** - carrier (cart attribute / line item property / both) and why; design (components / 1 or 2 SVG images) and why exact design wasn't possible; extension type and target.
3. **A/B test** - repo path `shadow-drip-experiments\src\<Client>\<TICKET>\<VAR>\`, each variation (incl. control) with its files, the storefront changes built with `/new-abtest` (2A, with `dev-doc.md` and `.temp-test-knowledge\<TICKET>\` paths and QA result), attribute/property keys and values, built file paths to paste into the A/B tool.
4. **Extension** - app folder, every extension with its files, API version, scopes, image CDN URLs.
5. **Every file and folder touched** - table built from `changes-log.md`, with full absolute paths:
   | Path | Action (created / changed / renamed `old` → `new` / moved `from` → `to` / deleted) | What changed | Why |
   Include renamed and moved files/folders explicitly, with old and new names. Include changes outside the ticket (e.g. theme files, `siteLinks.js`, skill files).
6. **Store changes** - per store (dev / client): Files uploads, function activations (with customization IDs), checkout editor blocks, app installs; and what is still active that must be switched off after the test.
7. **QA results** - pass/fail per case with screenshot paths.
8. **Left for the user** - deploy (`shopify app deploy` - user only), client store install/activation/block, start the A/B test, and how to turn everything off after the test.
9. **Open risks / questions.**
