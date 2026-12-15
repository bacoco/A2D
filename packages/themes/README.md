# Theme presets

Shape bundles 42 presets from [tweakcn](https://github.com/jnsahaj/tweakcn/blob/a3b47b37cba97dd637de517aab52c45ec0f83456/utils/theme-presets.ts) under the [Apache License 2.0](LICENSE-tweakcn).

The original `defaultPresets` entries are split into [display names](noms.json) and [light and dark styles](palettes.json). See [theme controls and CSS support](../../docs/technique.md#themes).

## Community themes

[communaute.json](communaute.json) holds the 12 most liked themes of the [tweakcn community gallery](https://tweakcn.com/community) (Popular, All Time, read on 15 December 2026), with colors converted to hex. Three themes named after brands were left out. The gallery states no license for published themes; each entry keeps its author and source link. The remote lists them first, in ranking order.

| Theme | Author | Likes |
|---|---|---|
| [Light Green](https://tweakcn.com/themes/cmlhfpjhw000004l4f4ax3m7z) | Alexander VQ | 296 |
| [Zen Inspired Theme](https://tweakcn.com/themes/cmlm03etv000204lh15608kec) | Bikash | 291 |
| [AstroVista](https://tweakcn.com/themes/cmlk6zefr000004lbe9jygsqc) | Fernando Divino de Moraes Junior | 244 |
| [Minimal Neutral](https://tweakcn.com/themes/cmho4nr9l000h04l1gu419ckw) | Luis Llanes | 231 |
| [Tiesen](https://tweakcn.com/themes/cmie97f2b000704l27r9g1p11) | Tiến Trần | 229 |
| [qrafthive](https://tweakcn.com/themes/cmjgilzlg000404ju2wgs7uj9) | Fernando Divino de Moraes Junior | 224 |
| [designbyte](https://tweakcn.com/themes/cmcup07dt000104l4hj4eferh) | Gaurav Kumar | 203 |
| [VTRON](https://tweakcn.com/themes/cmjhgwebp000404jl22fv5sh6) | Developer Gaurav | 172 |
| [Sage Green](https://tweakcn.com/themes/cmlf6yp47000104ld4ijt51m7) | Mayank Pal | 151 |
| [Enterprise Mod 2](https://tweakcn.com/themes/cmlva2weo000104jr85nt08re) | nrichard1 | 146 |
| [Porfolio theme](https://tweakcn.com/themes/cmkqudn9u000904l4h6ii267o) | Atul Verma | 143 |
| [autoblog](https://tweakcn.com/themes/cmhxosuz5000804l7gqzefqxg) | DesignByte | 140 |

## Fonts

[polices.css](polices.css) serves 22 Google Fonts from local [Fontsource](https://fontsource.org) packages (SIL Open Font License 1.1), Latin subset only. A browser downloads a file only when a page uses the font. No request goes to Google. [polices.json](polices.json) lists them by category with system alternatives. The list combines the fonts used by the tweakcn presets and community themes with Roboto, Open Sans and Lato, which third-party rankings place at the top of Google Fonts usage.

## Shadows

The shadow variables (`shadow-color`, `shadow-opacity`, `shadow-blur`, `shadow-spread`, `shadow-offset-x`, `shadow-offset-y`) follow tweakcn. The page computes the layered shadows with the formula of tweakcn's `public/live-preview.js` (Apache License 2.0).
