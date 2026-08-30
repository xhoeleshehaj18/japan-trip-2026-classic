# Our Japan Trip 2026 — Web/PWA

Private hosted edition:

<https://our-japan-trip-2026.xhoeleshehaj18.chatgpt.site/Japan_Trip_2026_Improved.html#today>

On iPhone, open that link in Safari, sign in with ChatGPT once, then choose **Share → Add to Home Screen**. The installed PWA has standalone navigation, an offline app shell, Today/Next Stop, adaptive day plans, the interactive route map, preparation checklists, actual expenses, and portable backup/restore.

Trip memory is private and local to each browser or installed app. It survives normal reloads and restarts, but it does not automatically sync to another phone or to the native iOS app. Use **Prep → Export full backup** and **Import backup** to move or recover it.

To run this folder locally with full PWA behavior, serve it over HTTP instead of double-clicking the HTML file. For example:

```sh
python3 -m http.server 8765
```

Then open:

<http://localhost:8765/Japan_Trip_2026_Improved.html#today>

The separate `JapanTripIOS_Source` package contains the native SwiftUI/WKWebView edition with the same website bundled for offline use and native JSON/CSV share sheets.
