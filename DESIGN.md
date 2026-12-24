# SmileBay style guide

One project, three sites. They share the same parts and sizes. Colours, letters and page layouts change from site to site.

| Site | Address | Feel |
| --- | --- | --- |
| SmileBay Dental | `/` | Friendly, clear, bright |
| SmileBay Signature | `/signature/` | Grand, warm, unhurried |
| SmileBay Specialist | `/specialist/` | Calm, precise, modern |

## Colours

| Use | Dental | Signature | Specialist |
| --- | --- | --- | --- |
| Headings and dark areas | `#013160` | `#0c1c30` | `#123b3c` |
| Buttons | `#1f6fa8` | `#0c1c30` | `#143f40` |
| Accent | `#2f8ecd` | `#7d5c2a`, gold `#d9b777` on dark | `#1a7071` |
| Body text | `#40566b` | `#4b4f57` | `#4a6162` |
| Soft background | `#f4f9fd`, cream `#faf8f5` | stone `#f3ede3` | `#f3f6f5` |
| Lines | `#d5e4ef` | `#cdbd9d` | `#c9d6d5` |

The clinic map uses cream land `#faf6ef` on light blue sea `#d9ebf7`.

## Letters

| Site | Headings | Text |
| --- | --- | --- |
| Dental | Libre Baskerville | Figtree |
| Signature | Marcellus | Figtree |
| Specialist | Hanken Grotesk, light | Hanken Grotesk |

Body text is 17px on Dental and 18px on the other two. Use sentence case for headings and buttons. Font files live in `assets/fonts`.

## Shared sizes

| Part | Size |
| --- | --- |
| Button | 54px high, 24px side space, 17px letters, weight 600, fully round |
| Small button | 42px high, 16px side space |
| Button in the floating menu | 46px high, 20px side space |
| Menu links | 17px letters, 28px line |
| Space between menu parts | 32px |
| Corners | 16px on Dental, 28px on Signature, 36px on Specialist, a little smaller on phones |

Change these in `assets/css/main.css`. `signature.css` and `specialist.css` only change the look, not the sizes.

## Screen widths

- 1080px and below: phone menu
- 900px and below: one column
- 560px and below: forms in one column

## Rules

- Two sections that touch never share the same background.
- The menu bar is see-through or full width at the top. It shrinks and floats on glass after scrolling.
- Choice lists and submenus are our own, not the ones from the phone or computer.
- Films and moving parts play by themselves, with no pause buttons. They stop for visitors who ask their device for less motion.
- People in photos wear the black uniform. Use the newest photos.
- Pictures in one row have the same height.
- Text on photos needs a dark fade behind it.

## Words

- Short sentences and plain words. Say what the clinic does, where and when.
- Name the treatment first, then explain it.
- No promises about results.

## Keeping it light

- Add pictures with `partial "img.html"`. It makes several widths, so phones download small files.
- Give `sizes` the width the picture really takes on screen.
- Only the first picture on a page gets `"eager" true`.
- Each page lists its scripts in its `scripts` block. Do not add a script to every page if one page needs it.
- Fonts, scripts and pictures come from this project, not from other websites.
- Films use `preload="none"` and a still picture.
