# CraftQuote

**A lightweight, privacy-first cost estimator for small custom furniture workshops.**

CraftQuote helps a workshop prepare a first-pass estimate for a custom order. It combines panel materials, edge banding, hardware, labour, additional expenses, markup, and optional tax in one browser-based worksheet.

- No account, backend, database, or build step.
- No third-party JavaScript dependencies.
- Drafts are stored in the current browser using `localStorage`.
- Export and import estimates as JSON; export line items as CSV.
- Print a clean estimate or save it as PDF using the browser's print dialog.
- Responsive layout and Russian-language interface.

## Run locally

1. Download or clone this repository.
2. Open `index.html` in a modern browser.
3. Start a new estimate and add the rows you need.

Some browsers restrict JavaScript modules when an HTML file is opened directly. If that happens, run a local static server from the repository folder:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Try the example

Import [`examples/demo-estimate.json`](examples/demo-estimate.json) in the app using **Import JSON** to see a filled sample estimate. All prices and dimensions in the example are fictional.

## Publish a live demo with GitHub Pages

The repository includes a GitHub Actions workflow for publishing the static app. After pushing the `main` branch, open **Settings → Pages** in the GitHub repository and set the build source to **GitHub Actions**. The workflow will publish the app on subsequent pushes.

## How calculations work

### Panel materials

For each material row, CraftQuote calculates the total part area and estimates the number of sheets:

`ceil((total part area × (1 + waste percentage)) / sheet area)`

The sheet estimate is multiplied by the sheet price. Edge banding is calculated separately from metres per unit, quantity, and price per metre.

**Important:** this is an area-based budgeting estimate, not a cutting-pattern optimiser. It does not guarantee that all parts fit on the calculated number of sheets. A real cutting plan must account for part arrangement, grain direction, saw kerf, defects, trim allowances, and usable sheet dimensions. Verify sheet quantities before purchasing materials or quoting a fixed price.

### Final price

1. Direct cost = panels + edge banding + hardware + labour + additional expenses.
2. Markup = direct cost × markup percentage.
3. Tax = (direct cost + markup) × tax percentage.
4. Client price = direct cost + markup + tax.

The tax calculation is a simple configurable estimate, not tax or accounting advice. Adapt it to local rules and the workshop's tax status.

## Tests

Requires Node.js 20 or newer. No packages need to be installed.

```bash
npm run check
npm test
```

## Privacy

The app has no server and does not transmit estimate data. Data is saved only in the browser's local storage. Clearing browser data or using a different browser/device may remove or hide the draft. Use JSON export for backups. Do not enter sensitive customer information on a shared device.

## Contributing

Bug reports, calculation edge cases, accessibility improvements, translations, and feature proposals are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

MIT. See [LICENSE](LICENSE).
