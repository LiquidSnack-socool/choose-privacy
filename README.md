# Choose Privacy

A Firefox extension that helps you build two privacy habits:

- **Hide Google sign-in buttons** on websites, so you are less likely to log in with Google by reflex.
- **Highlight the "decline optional cookies" button** in cookie consent banners, so you can choose necessary-only cookies quickly.

It never accepts cookies for you, never clicks cookie buttons, sends no data anywhere, and keeps no browsing history.

> Status: early version (1.0.0). Tested in Chromium with a stubbed extension API. Firefox testing is still needed.

---

## Table of contents

- [Features](#features)
- [How it works](#how-it-works)
- [Privacy and permissions](#privacy-and-permissions)
- [Installation](#installation)
- [Usage](#usage)
- [Project structure](#project-structure)
- [Settings and storage](#settings-and-storage)
- [Supported sites and languages](#supported-sites-and-languages)
- [Known limitations](#known-limitations)
- [Development](#development)
- [Testing](#testing)
- [Building the ZIP for AMO](#building-the-zip-for-amo)
- [Contributing](#contributing)
- [License](#license)

---

## Features

### Google Login Hider

- Finds Google sign-in buttons by their text, `aria-label`, `title`, image `alt` text, and Google Identity Services elements (`.g_id_signin`, `g-signin2`, the credential picker and its iframe).
- Recognizes phrases such as *Sign in with Google*, *Continue with Google*, *Login with Google*, *Google Sign-In*, *Войти через Google*, *Продолжить с Google*.
- Other providers (Apple, Facebook, email, and so on) are never hidden, even when the page also contains Google.
- Hides elements with `display: none` through a `data-cp-hidden` attribute. Nothing is removed from the DOM, so page layout and JavaScript behavior are preserved.
- Works on single-page apps: a `MutationObserver` re-checks the page when content changes.

### Cookie Choice Helper

- Detects common consent banners, including **OneTrust**, **Cookiebot**, **Didomi**, **Cookie Yes**, **Complianz**, and **Usercentrics** (including its shadow DOM), plus generic banners that mention cookies.
- Recognizes decline buttons such as *Reject all*, *Decline all*, *Deny all*, *Necessary only*, *Only necessary*, *Отклонить все*, *Только необходимые*.
- **Outlines** the decline button and shows a short hint in the corner of the page. The hint can be closed.
- Never clicks *Accept all*.
- Never clicks *Reject all* on its own. It only outlines the button; the user clicks.
- Never changes necessary-cookie settings and never overrides a user's choice.
- If it cannot reliably identify a decline button, it does nothing. If it finds only an accept button for a while, it shows a hint instead.

### Popup

- 320 × 400 px, light and dark themes following the system setting.
- Master switch, one switch per module, and a "Pause on this site" switch for the current domain.
- Counters for Google buttons hidden and cookie hints shown.
- Neutral messages such as *Your privacy matters.*

### Settings page

- Site exceptions: one domain per line; subdomains are included automatically.
- All-time statistics:
  - Google buttons hidden;
  - page visits where Google sign-in was hidden;
  - cookie reject hints shown;
  - times the user clicked a highlighted decline button.

---

## How it works

```
 popup.js ──► browser.storage.local ◄── options.js
                     │
          ┌──────────┴──────────┐
   google-login.js        cookie-helper.js      (content scripts, every http/https page)
          │                     │
          └──── shared/common.js (settings, exceptions, throttled MutationObserver)
                     │
          background.js  (serializes counter updates in one queue)
```

1. On each page, `shared/common.js` loads the settings. If the extension is on, the module is enabled, and the site is not an exception, the module starts observing the document.
2. The observer is throttled (300 ms). Each scan first resets previous markings and then reapplies them, so stale hides disappear when a page changes.
3. Scans run again at 1.5 s and 5 s after load to catch late banners.
4. Changing a setting in the popup or settings page takes effect immediately on open tabs through `storage.onChanged`.
5. Counters are sent to the background script, which updates them one at a time so parallel tabs do not overwrite each other.

---

## Privacy and permissions

| Item | Value |
|---|---|
| Declared permissions | `storage` only |
| Content scripts | `http://*/*` and `https://*/*`, CSS and JS at `document_idle` |
| Network requests | None |
| Analytics and telemetry | None |
| Browsing history | Not collected |
| Data storage | `browser.storage.local` on the device only |
| Firefox data consent | `data_collection_permissions.required: ["none"]` |

The content scripts need access to pages in order to read the DOM. They do not read form fields, passwords, tokens, or OAuth requests, and they do not modify forms. The extension does not use the `cookies` API.

Counters record only the number of events. They do not store URLs or domains.

---

## Installation

### Temporary installation for testing (Firefox 140+)

1. Download the latest `choose-privacy.zip` from the [Releases](../../releases) page, or clone the repository.
2. If you downloaded the ZIP, unpack it.
3. Open `about:debugging#/runtime/this-firefox`.
4. Click **Load Temporary Add-on…** and select `manifest.json`.
5. Reload any open tabs so the content scripts run.

Temporary add-ons are removed when Firefox restarts. To keep the extension, install a signed build from addons.mozilla.org (AMO) once it is published, or load it again after each restart.

### From source

```bash
git clone https://github.com/<your-account>/choose-privacy.git
cd choose-privacy
```

No build step is needed. The extension runs directly from the source files.

---

## Usage

### Turning modules on and off

Open the popup from the toolbar icon:

- **Master switch** (top right): turns the whole extension on or off.
- **Google Login Hider**: hides Google sign-in buttons.
- **Cookie Choice Helper**: highlights decline buttons in cookie banners.

### Pausing on a site

Open the popup on the site and turn on **Pause on this site**. The domain is added to the exceptions list. Turning the switch off removes it.

### Managing exceptions

Open the **Exceptions and statistics** page from the popup, or open the extension's options through `about:addons`. Enter one domain per line:

```
example.com
login.example.org
```

Entries like `https://www.example.com/path` are normalized to `example.com`. Invalid lines are skipped and reported after saving.

### Reading the statistics

The popup shows counts for the current session's totals. The options page shows all-time counts. Statistics are stored only on this device and can be reset by clearing the extension's storage (see [Settings and storage](#settings-and-storage)).

---

## Project structure

```
choose-privacy/
├── manifest.json              Manifest V3, Firefox-specific settings
├── shared/
│   └── common.js              Settings, exceptions, text normalization, throttled observer
├── content/
│   ├── google-login.js        Google sign-in detection and hiding
│   ├── cookie-helper.js       Cookie banner detection and highlighting
│   └── content.css            Rule for [data-cp-hidden]
├── background/
│   └── background.js          Serialized counter updates
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── options/
│   ├── options.html
│   ├── options.css
│   └── options.js
├── icons/
│   ├── icon-48.png
│   └── icon-96.png
└── README.md
```

---

## Settings and storage

Keys in `browser.storage.local`:

| Key | Type | Default | Purpose |
|---|---|---|---|
| `enabled` | boolean | `true` | Master switch |
| `googleHider` | boolean | `true` | Google Login Hider module |
| `cookieHelper` | boolean | `true` | Cookie Choice Helper module |
| `exceptions` | string[] | `[]` | Domains where the extension is paused |
| `googleButtons` | number | `0` | Google buttons hidden, all time |
| `googlePages` | number | `0` | Page loads with at least one Google button hidden |
| `cookieHints` | number | `0` | Banners highlighted |
| `cookieChoices` | number | `0` | Clicks on a highlighted decline button |

To reset statistics, remove the `googleButtons`, `googlePages`, `cookieHints`, and `cookieChoices` keys, or reinstall the extension.

---

## Supported sites and languages

**Languages.** Button text is recognized in **English and Russian**. Other languages are not detected, so the extension does nothing on banners written only in another language.

**Consent platforms.** Specific selectors exist for OneTrust, Cookiebot, Didomi, Cookie Yes, Complianz, and Usercentrics. Other platforms are handled by generic text matching inside elements that mention cookies.

**Google sign-in.** Works on any site whose button text or markup matches the rules above, in any page language, as long as the Google label is in English or Russian.

---

## Known limitations

- Only English and Russian button text is recognized.
- Banners inside iframes and closed shadow DOM are not handled. Open shadow DOM is handled only for Usercentrics.
- A single button labeled only *Necessary* (without the word *cookies*) is not highlighted, because it may be a menu item. This is deliberate.
- Some sites place Google buttons inside closed shadow DOM; those cannot be hidden.
- Detection is heuristic. Banners that change their wording or structure may stop being recognized. Please open an issue with the site name and the banner's button text.
- Firefox only. Chromium is not a target, and the manifest uses Firefox-specific keys.

---

## Development

- No frameworks and no build step. Plain JavaScript, HTML, and CSS.
- Use `browser.*` APIs, as Firefox provides them.
- Both content modules run through `CP.run()` in `shared/common.js`. Add a new module there instead of creating its own observer.
- Keep changes that touch the DOM non-destructive: use the `data-cp-hidden` attribute and CSS, and never remove nodes.
- Keep the permission list minimal. Do not add permissions without a clear reason and a note in the changelog.

Run the Firefox developer tools (`about:debugging`) to see console messages from content scripts. Messages are prefixed with `Choose Privacy:`.

---

## Testing

Manual checks:

**Google Login Hider**
1. Open a page with a *Sign in with Google* button and one with *Sign in with Apple*.
2. Confirm the Google button is hidden and the Apple button stays visible.
3. Turn the module off in the popup. The Google button should reappear without a reload.
4. Add the site to exceptions. The button should stay visible.

**Cookie Choice Helper**
1. Open a site with a OneTrust, Cookiebot, or Usercentrics banner in a private window.
2. Confirm the decline button is outlined and a hint appears in the bottom-left corner.
3. Confirm the extension did not click anything and the banner is still open.
4. Click the outlined button yourself and check that the counter `cookieChoices` increases.

Automated checks used during development: a Playwright script in Chromium with a stubbed `browser` object covering the Google rules, the cookie rules, the storage reset, and the popup and options pages. The script is not included in the repository yet. Contributions are welcome.

---

## Building the ZIP for AMO

`manifest.json` must be at the root of the archive. From the project folder:

```bash
zip -r ../choose-privacy.zip . -x '*.DS_Store' 'README.md' '.git/*'
```

On Windows PowerShell:

```powershell
Compress-Archive -Path manifest.json,shared,content,popup,options,background,icons -DestinationPath ..\choose-privacy.zip -Force
```

Before submitting:

1. Replace `browser_specific_settings.gecko.id` (`choose-privacy@local.extension`) with a permanent ID, for example `choose-privacy@yourdomain.example`.
2. Replace the placeholder icons in `icons/`.
3. Run `npx web-ext lint` from the project folder.
4. Increase `version` for each release.
5. Upload the ZIP at [addons.mozilla.org/developers](https://addons.mozilla.org/developers/).

The manifest declares `data_collection_permissions: { "required": ["none"] }`, which requires `strict_min_version` 140.0 or later.

---

## Contributing

1. Open an issue describing the bug or the new banner or sign-in pattern. Include the site name if possible.
2. Fork the repository and create a branch.
3. Keep changes small and focused. Do not add permissions, network requests, or analytics.
4. Describe how you tested the change in the pull request.

---

## License

Licensed under the MIT License.
