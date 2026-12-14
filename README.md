CraftQuote

A free, browser-based cost estimator for small custom furniture workshops.

CraftQuote helps small furniture workshops prepare cost estimates for custom orders. It brings materials, edge banding, hardware, labour, additional expenses, markup, and tax into one simple interface.

Live demo: https://danry777.github.io/Craftquote/
Repository: https://github.com/danry777/craftquote

Features

- Panel materials: calculate costs by sheet or by square metre.
- Edge banding: track metres and price per metre separately.
- Hardware and additional expenses: calculate totals from quantity and unit price.
- Labour costs: fixed payment, hourly payment, or percentage-based payment.
- Markup and tax: configure percentages and calculate the final customer price.
- Export: download estimates as JSON or CSV.
- PDF: print an estimate or save it as PDF through the browser's print dialog.
- Local storage: keep the current draft in the browser without creating an account.

## Screenshots

### Main interface
![CraftQuote main interface](screenshots/Screenshot_20261213_232749_Chrome.jpg)

### Cost calculation
![Cost calculation](screenshots/Screenshot_20261213_233146_Chrome.jpg)

### PDF estimate
![PDF estimate](screenshots/Screenshot_20261213_233206_Print%20Spooler.jpg)

Privacy

CraftQuote is a client-side application. It does not require an account or a backend server. Estimate data is stored in the browser's local storage and is not uploaded to a CraftQuote server.

Use JSON export to create backups. Clearing browser data or switching devices may make locally stored estimates unavailable.

Getting started

Open the "live demo" (https://danry777.github.io/Craftquote/).

To run the project locally:

1. Clone or download this repository.
2. Open a terminal in the project directory.
3. Start a local static server:

python -m http.server 8000

4. Open http://localhost:8000 in your browser.

A local server is recommended because the application uses JavaScript modules.

Calculation overview

Panel materials

Each row supports two pricing methods:

- Price per sheet: number of sheets × price per sheet.
- Price per m²: number of sheets × sheet area × price per m².

Sheet dimensions are entered in millimetres.

Edge banding

Edge banding is calculated separately:

"Length in metres × price per metre"

Other costs

Hardware and additional expenses use:

"Quantity × unit price"

Labour

Labour can be entered as:

- Fixed payment
- Hourly payment
- Percentage of a selected cost basis

Final estimate

The final estimate combines direct costs, markup, and tax. Percentage-based labour is included in the calculation.

Important: CraftQuote is a budgeting tool, not a cutting-pattern optimiser, accounting system, or tax calculator. Verify material quantities, workshop costs, and tax settings before sending a final quote to a customer.

Contributing

Bug reports, calculation edge cases, accessibility improvements, translations, and feature suggestions are welcome.

Please read "CONTRIBUTING.md" (CONTRIBUTING.md) before opening an issue or pull request. Do not include private customer information or confidential estimates.

License

CraftQuote is distributed under the MIT License. See "LICENSE" (LICENSE).
