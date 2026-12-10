# Theme

The whole colour scheme lives in one place: the `@theme` block at the top of
`src/index.css`. Change the hex values there and every page follows. No
component hard-codes a colour.

| Token | Role |
| --- | --- |
| `cream`, `card` | page and card surfaces |
| `sand` | tinted panel behind cards, inputs, strips |
| `sky` | the big brand panel (hero, banners) |
| `ink` | body text and solid buttons |
| `night` | the darkest surface (top bar, footer) |
| `gold` | the accent: rules, links, hover, active state |
| `muted` | secondary text |
| `line` | hairlines and borders |
| `success`, `sale` | stock and discount states |

The old token names (`navy`, `dark`, `green`, `skyblue`) point at the same
values, so components written against them stay in theme.

`public/brand/*.svg` (the logo and marks) carry the palette as literal hex
values inside the SVG files. When you swap the palette, update those files too:
the mark uses the accent, the wordmark uses `ink`, and the `-light` files use
white.

Current palette: black `#111111`, white `#ffffff`, light blue `#a9dcea`, accent
`#2b9cc0`.
