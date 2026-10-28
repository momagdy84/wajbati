# Wajbati design

Figma file (private draft): https://www.figma.com/design/y5K2K1LVNspJIKHpavHxxk

It holds the Plan screen in Arabic (RTL) and English (LTR), plus the Arabic Recipe, Settings
(kitchen tools) and List screens. Colours are Figma variables in the "Wajbati colors" collection
and match `src/theme.ts`. Meal card, chip, tool tile and list line are components.

- Figma has no IBM Plex Sans Arabic, so the file uses Noto Sans Arabic for Arabic body text and
  IBM Plex Sans for English. The app itself uses IBM Plex Sans Arabic. Display text (the wordmark, the
  budget total, titles) is Alexandria ExtraBold in both.
- Direction is manual in both places: the first child of a row sits on the right in Arabic.
- Settings, List and Recipe frames are drawn at full scroll height, with the tab bar at the end.
- Food tiles are emoji on a palette tint, standing in for photos.
