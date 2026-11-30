# Wajbati

A weekly dinner planner that fits a budget, Arabic first. Working name.

## What it does

- Plans the week's dinners and keeps the total inside a budget you set.
- Scales every recipe to the number of people eating.
- Builds one combined grocery list, costed per store, and leaves out items you already have.
- Works in Arabic (right to left) and English.
- Imports grocery price captures from a CSV file, flags prices far from the estimate, and warns when prices are old.

## Tech

Expo and React Native with TypeScript. It runs on iOS, Android and the web.

## Run it

```bash
npm install
npm start        # Expo dev server
npm test         # planner and price import tests
```

Update prices from a capture file (preview first, then apply):

```bash
npx tsx scripts/import-prices.ts scripts/capture-template.csv
npx tsx scripts/import-prices.ts scripts/capture-template.csv --write
```

## Status

Early stage. Prices are estimates unless imported from a capture. The name has not been checked as a trademark, and the project is not affiliated with any retailer. See `DESIGN.md` for the design notes.

## License

MIT
