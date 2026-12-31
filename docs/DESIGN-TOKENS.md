# SKN ID colour tokens

Use the same sRGB values in the website and Figma. The source is `src/styles.css`, shared by the public site and application. In Figma, create a colour collection with Light and Dark modes. Keep the brand primitive identical in both. The derived values below are rounded to the nearest 8-bit channel.

| Figma variable | CSS property | Light | Dark | Use |
| --- | --- | --- | --- | --- |
| Brand/Vermilion | --accent | #FF4500 | #FF4500 | Saved heart on white, unread indicator on page or card |
| Heart/Hover | --accent-hover | #E63E00 | #E63E00 | 90% brand mixed with black |
| Heart/Pressed | --accent-pressed | #CC3700 | #CC3700 | 80% brand mixed with black |
| Heart/Focus | --accent-focus | Heart/Pressed | Heart/Pressed | 2 px ring inset on the white disc |
| Text/On dark | --accent-on-dark | #FF6126 | #FF6126 | 85% brand mixed with white |
| Text/Accent | --accent-text | #BD3300 | Text/On dark | Emphasis and pressed unread indicators. Light uses 74% brand mixed with black |
| Foil/Highlight | --foil-highlight | #FFB599 at 58% | Same | 40% brand mixed with white |
| Foil/Edge | --foil-edge | Brand/Vermilion at 68.63% | Same | Top reflection |
| Foil/Side | --foil-side | Brand/Vermilion at 60% | Same | Right reflection |
| Foil/Sheen | --foil-sheen | Brand/Vermilion at 12.94% | Same | Diagonal reflection |

Keep the four existing gradient shapes, mask and fingerprint on the identity card. In Figma apply foil opacity to the individual stops, leaving the card and content opaque. Reserve foil for that card alone. Keep public calls to action, floating navigation and routine progress monochrome. Keep completion, warning and destructive colours independent.

## Contrast checks

- Vermilion against white is 3.44∶1. On the light card (#F4F4F4) it is 3.13∶1. Use it for these icons only. Against the dark page and card the ratios are 5.75∶1 and 5.16∶1.
- The hover and focus colours against the heart’s white surface are 4.15∶1 and 5.11∶1. Preserve the white disc and the unread indicator’s page-coloured surround.
- For normal text require at least 4.5∶1. Text/Accent reaches 4.80∶1 on #EAEAEA in light mode and 5.17∶1 on #242424 in dark mode. Do not place the raw brand colour on light surfaces for text or on #EAEAEA for meaningful icons (2.86∶1).
- Preserve accessible names, pressed states and unread counts. Verify rendered contrast again when changing surfaces or opacity.
