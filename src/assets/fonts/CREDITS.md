# App fonts

TableTrack uses exactly two font families, both bundled locally so the app looks
the same on the web and in the Android WebView.

| Family | Role | File | License |
|---|---|---|---|
| **Inter** | Everything (UI, labels, body, buttons) | `inter-latin-var.woff2` | SIL Open Font License 1.1 (`OFL-Inter.txt`) |
| **Lora** | Display (titles, large numbers, wordmark) | `lora-latin-var.woff2` | SIL Open Font License 1.1 (`OFL-Lora.txt`) |

Both are variable fonts (weight 400–700) in the Latin subset, downloaded from
Google Fonts. The app only needs these two families; no system font stack is
used for UI or display text.
