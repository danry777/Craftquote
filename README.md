# CraftQuote

**A free, browser-based cost estimator for small custom furniture workshops.**

CraftQuote helps furniture workshops estimate the cost of custom orders. A single estimate can include panel materials, edge banding, hardware, labour, additional expenses, markup, and tax.

[Live demo](https://danry777.github.io/Craftquote/) · [Repository](https://github.com/danry777/craftquote) · [Русская версия](README_RU.md)

## Screenshots

### Main interface

![CraftQuote main interface](screenshots/Screenshot_20261213_232749_Chrome.jpg)

### Cost calculation

![CraftQuote cost calculation](screenshots/Screenshot_20261213_233146_Chrome.jpg)

### PDF estimate

![CraftQuote PDF estimate](screenshots/Screenshot_20261213_233206_Print%20Spooler.jpg)

## Features

- **Panel materials:** calculate costs by sheet or by square metre.
- **Edge banding:** track length and price per running metre separately.
- **Hardware and additional expenses:** calculate totals from quantity and unit price.
- **Labour:** fixed payment, hourly payment, or percentage-based payment.
- **Markup and tax:** configure percentages and calculate the final customer price.
- **Import and export:** import and export estimates as JSON; export estimate line items and totals as CSV.
- **Printing:** print an estimate or save it as a PDF through the browser's print dialog.
- **Local storage:** the current draft is automatically saved in the browser.

## Calculation overview

### Panel materials

Each panel-material row supports two pricing methods:

**Price per sheet**

Number of sheets × price per sheet.

**Price per m²**

Number of sheets × sheet area × price per m².

Sheet width and height are entered in millimetres. For the per-square-metre method, the sheet area is converted to square metres. Sheet dimensions are not used to calculate the price in the per-sheet mode.

### Edge banding

Edge banding is calculated separately:

Length in metres × price per running metre.

### Hardware and additional expenses

These items use the following formula:

Quantity × unit price.

### Labour

Three payment methods are available:

- **Fixed payment** — a specified amount.
- **Hourly payment** — hours worked × hourly rate.
- **Percentage-based payment** — a percentage of a selected base: cost, cost plus markup, or the final customer price.

Percentage-based labour is included in the estimate total.

### Markup and tax

Markup is added to direct costs. Tax is calculated on the direct costs plus markup. The resulting amount is the final customer price.

**Important:** CraftQuote is intended for preliminary cost estimates. It is not a cutting-pattern optimiser, accounting system, or tax calculator. It does not check whether parts physically fit on a sheet. Verify cutting layouts, workshop expenses, and tax settings before purchasing materials or sending a final quote to a customer.

## Run locally

To try the application, open the [CraftQuote live demo](https://danry777.github.io/Craftquote/).

To run the project on your computer:

1. Clone the repository or download its archive.
2. Open a terminal in the project directory.
3. Start a local static server:

```bash
python -m http.server 8000
```

4. Open this address in your browser:

```text
http://localhost:8000
```

A local server is recommended because the application uses JavaScript modules.

## Privacy and data storage

CraftQuote runs in the browser and does not require an account or its own backend server.

The current draft is stored in the browser's local storage (`localStorage`). Estimate data is not sent to a CraftQuote server. The current version stores one active draft.

Use JSON export to create backups. Clearing browser data or switching devices may result in the loss of a locally stored estimate.

Do not enter confidential customer information on a public or shared device.

## Roadmap

You can follow planned work and submit suggestions in [GitHub Issues](https://github.com/danry777/Craftquote/issues). Current planned tasks include:

- [Add automated tests for the calculation engine](https://github.com/danry777/Craftquote/issues/1).
- [Improve validation of imported JSON estimates](https://github.com/danry777/Craftquote/issues/2).
- [Support managing multiple estimates in the browser](https://github.com/danry777/Craftquote/issues/3).

These are planned improvements, not features available in the current release.

## Contributing

Bug reports, reproducible calculation examples, feature suggestions, and pull requests are welcome.

Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting changes. When reporting a bug, include the browser, operating system, input values, and expected result. Do not publish personal customer information or confidential estimates.

## License

This project is distributed under the [MIT License](LICENSE).
