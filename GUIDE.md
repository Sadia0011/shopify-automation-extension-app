# Beginner guide: `abtest-checkout-extension` skill

This skill helps Claude Code build a **Shopify checkout extension that only appears for A/B test visitors**. It works step by step and waits for your OK after every step, so nothing happens without you.

---

## 1. What the skill does (in plain words)

A/B testing tools can't run code inside the Shopify checkout. So the work has two parts:

1. **The A/B test (storefront).** JavaScript that runs on the shop and writes a small marker into the cart, for example `_see-402: "true"` (plus `_see-402_device_type: "mobile"` if needed).
2. **The checkout extension.** It reads that marker. If the marker is there, it does its job (shows an image/text, hides or reorders payment/shipping methods, changes a price). If the marker isn't there, it does nothing, so normal customers see the normal checkout.

```
Shop page (A/B test JS) ──writes──> cart marker ──read by──> checkout extension
```

The marker is either a **cart attribute** (for the whole checkout) or a **line item property** (per product, e.g. price tests). The skill picks the right one from the ticket and asks you to approve it.

---

## 2. One-time setup (do this first)

### 2.1 Tools to install
| Tool | Why | Check |
|---|---|---|
| **Claude Code** | Runs the skill | `claude --version` |
| **Node.js** (LTS) + npm | A/B test build + Shopify CLI | `node -v` |
| **Shopify CLI** | Create and run extensions | `shopify version` (install: `npm install -g @shopify/cli`) |
| **Git** | Repos | `git --version` |
| **Google Chrome** + the **Claude in Chrome** extension | Claude tests in the browser | Extension icon visible, signed in |

### 2.2 Accounts and access
- **Shopify Partner / dev access** to the development store **`drip-dev-eho-store`** (admin: https://admin.shopify.com/store/drip-dev-eho-store). Ask your lead for the storefront password.
- Access to the **client's store** (only needed at the end, for release).
- **Jira** (Atlassian) access to read tickets. Connect it in Claude Code (`/mcp` → Atlassian → Authenticate), or paste the ticket text.
- **Figma** access to the ticket's designs. Connect it: `claude mcp add --scope user --transport http figma-remote-mcp https://mcp.figma.com/mcp`, then `/mcp` → `figma-remote-mcp` → **Authenticate**.

### 2.3 The A/B test repo
Clone **`shadow-drip-experiments`** (ask your lead for the URL) and run `npm install` inside it. A good place is your Desktop or Documents folder, e.g.:
```
C:\Users\<you>\Desktop\shadow-drip-experiments
```
Its `.claude\` folder has the `/new-abtest` workflow, which the skill uses for the shop-side changes of a test. Tip: if the test has shop changes, you can also open a second Claude Code inside `shadow-drip-experiments` and run `/new-abtest <TICKET>` there, so all its skills and agents are loaded. In the skill this folder is called `<SHADOW_REPO>`. The skill looks for it in the usual places (Desktop, OneDrive Desktop, Documents, next to your work folder). If it can't find it, it asks you which folder to use.

### 2.4 Install the skill
1. Unzip `abtest-checkout-extension.zip`.
2. Copy the folder `abtest-checkout-extension` into your personal skills folder:
   ```
   C:\Users\<you>\.claude\skills\abtest-checkout-extension\
   ```
   (Create `skills` if it doesn't exist.) It must contain `SKILL.md` directly inside it.
3. Restart Claude Code. Type `/` and you should see **`abtest-checkout-extension`** in the list.

### 2.5 Paths: nothing to edit
The skill has no personal paths. It uses two placeholders and works out the real folders itself:
| Placeholder | Meaning | How the skill finds it |
|---|---|---|
| `<WORK_DIR>` | Your Shopify work folder (e.g. `D:\shopify-work`). Ticket folders `<TICKET>\` and apps `<TICKET>-extension-app\` go here | The folder you start Claude Code in. If that isn't your work folder, it asks you once |
| `<SHADOW_REPO>` | Your `shadow-drip-experiments` clone | Searches the usual places, otherwise asks you |
| `<WORK_DIR>\BOD-398-…` etc. | Example extensions the skill learns from | Optional. If you don't have them, the skill still works |

Tip: create one work folder (e.g. `D:\shopify-work`) and always start Claude Code there.

> **Security:** the storefront password is not stored in this repo. Ask your lead for it and never commit it.

---

## 3. How to use it

1. Open a terminal in your work folder (e.g. `D:\shopify-work`) and start Claude Code: `claude`
2. Start the skill with the ticket key:
   ```
   /abtest-checkout-extension SEE-402
   ```
   You can add extra info after the key, e.g. the Figma link or the client store.
3. Claude does **one step at a time**, writes a document, shows you a summary and **stops**. Read it. Reply "ok" / "approved" to continue, or tell it what to change.

### Commands you run yourself
Some commands need your Shopify login, so Claude asks you to run them. Type them in Claude Code with a `!` in front, so the output lands in the chat:
```
! shopify app init
! shopify app generate extension
! shopify app dev
```

---

## 4. The steps, and what you do in each

| Step | What Claude does | What you do | Document (in `<work folder>\<TICKET>\`) |
|---|---|---|---|
| **1. Understand** | Reads the Jira ticket and Figma. Decides: **cart attribute or line item property**; **static or dynamic** section; **components or SVG image** (1 image, or 2 if desktop and mobile differ); the **exact position** on desktop and mobile | Check the summary. Answer open questions. Approve | `01-task-summary.md` |
| **2A. The actual A/B test (always first)** | Builds everything the test changes on the shop (e.g. PDP, cart drawer) with the shadow repo's **`/new-abtest`** workflow (ticket analysis, Figma extract, page inspect, builder, QA on the client site). Skipped only if the test does nothing except set the marker and you confirm that | Approve the AC/plan, then the QA results | `dev-doc.md` in the variation folder, `.temp-test-knowledge\<TICKET>\` |
| **2B. Marker (after 2A is approved)** | Adds the cart attribute or line item property to the same variation (+ control), so the test connects to the extension, then tests on the dev store that the marker is **added and removed** correctly (empty cart, mobile/desktop, no loops) and that the 2A changes still work | Approve the marker names + code, then approve the test results | `02-abtest-attribute.md` |
| **3. Plan** | Decides the extension type (checkout UI or function) and where it goes. Writes the plan | Approve | `03-extension-plan.md` |
| **4. Build** | Builds the extension in `<TICKET>-extension-app` | Run `! shopify app init` / `! shopify app generate extension` when asked. Approve | — |
| **5. Test** | Runs on the dev store: marker on → works, marker off → nothing. Compares with Figma on desktop + mobile, checks the position | Run `! shopify app dev` (choose **drip-dev-eho-store**). Approve results | `05-qa.md` |
| **6. Handoff** | Writes how to switch it on: GraphQL steps (function) or click-by-click checkout editor steps (UI block) | Read it | `06-handoff.md` |
| **7. Final report** | Lists everything: decisions, files, **every file/folder created/changed/renamed with full paths**, store changes, QA, what's left for you | Read it, then **deploy yourself** | `07-final-report.md`, `changes-log.md` |

---

## 5. Rules the skill always follows (so you know what to expect)

- **It never deploys.** `shopify app deploy` is always done **by you**, after all QA is done.
- **Testing happens on the dev store** (`drip-dev-eho-store`). The client store comes only at the end, and every live action needs your OK.
- **No marker = no change.** Customers outside the test always see the normal checkout.
- **Exact Figma design:**
  - **Static** section (same for everyone, e.g. trust badges) that checkout can't build exactly → Claude tells you why and exports the design from Figma as **SVG**: 1 image, or 2 if desktop and mobile differ. If the export fails, it asks you for the images.
  - **Dynamic** section (prices, dates, product names, buttons) → never an image. Claude tells you **"the exact design is not possible"**, lists every difference, and waits for your OK.
- **Same position as Figma** on desktop and on mobile. If the positions differ, each device gets its own placement and shows only there.
- **Naming:** no ticket key inside the app. Extension folder, handle and name are only the feature, e.g. `trust-list` (not `see-402-trust-list`). The ticket key is only in the app folder `SEE-402-extension-app` and the ticket docs folder.
- **A/B tool is read-only.** Claude doesn't save or publish anything there. You paste the built file yourself.
- **Every change is logged** in `changes-log.md`.

---

## 6. Where things end up

```
<work folder>\
├── SEE-402\                     ← ticket documents
│   ├── 01-task-summary.md … 07-final-report.md
│   ├── changes-log.md
│   └── images\                  ← SVGs exported from Figma
└── SEE-402-extension-app\       ← the Shopify app
    └── <app>\extensions\trust-list\ …

shadow-drip-experiments\src\<Client>\SEE-402\1\build\SEE-402_1.js   ← paste this into the A/B tool
```

---

## 7. After the skill is finished (your release checklist)

1. Read `07-final-report.md`.
2. Run `shopify app deploy` in the app folder **yourself**.
3. Install the app on the **client store**.
4. Switch it on there: place the block in the checkout editor (UI) or run the activation GraphQL (function). Follow `06-handoff.md`.
5. Upload the SVG images to the client's Shopify Files if they aren't there yet, and make sure the extension uses the client's image URLs.
6. Paste the built A/B test file(s) into the A/B tool and start the test.
7. Check the live checkout with the variation forced.
8. **After the test:** stop the A/B test, then remove the block or disable the customization.

---

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| `/abtest-checkout-extension` doesn't appear | The folder must be `C:\Users\<you>\.claude\skills\abtest-checkout-extension\SKILL.md`. Restart Claude Code |
| Claude asks where to build the A/B test | It can't find `shadow-drip-experiments`. Give it the path, or fix the path in `SKILL.md` |
| Extension doesn't show in checkout | Check `/cart.js` in the browser: is the marker there with exactly the same key? Is `shopify app dev` running? Is the block placed in the checkout editor? |
| Shows in dev preview at strange places | Normal: the dev preview (`?dev=`) shows blocks at default spots. Judge the position in the real checkout |
| Payment method not hidden/moved | Method names differ per language. Check the function logs for the real names |
| Claude wants to deploy | It shouldn't. Say no. Deploying is always your job |

---

## 9. Files in this skill

| File | What it is |
|---|---|
| `SKILL.md` | The instructions Claude follows |
| `GUIDE.md` | This guide |
| `templates/abtest-variation.js` | Example variation logic (sets the marker) |
| `templates/abtest-control.js` | Example control logic (removes the marker) |
| `templates/checkout-ui-gate.jsx` | Example checkout UI extension that checks the marker |
| `templates/function-gate.md` | Example function (payment/shipping/price) that checks the marker + activation GraphQL |
