# Contributing to CraftQuote

Thanks for considering a contribution.

## Before opening an issue

- Search existing issues to avoid duplicates.
- Include the browser and operating system when reporting a UI bug.
- For a calculation issue, provide a small reproducible example with units and the expected result.
- Do not include real customer names, addresses, phone numbers, or confidential estimates.

## Pull requests

1. Keep changes focused and explain the problem they solve.
2. Add or update tests for changes to calculation logic.
3. Run `npm run check` and `npm test` before submitting.
4. Do not add a runtime dependency without explaining why the built-in browser APIs are insufficient.
5. Keep user estimate data local unless a future feature is explicitly designed, documented, and reviewed for privacy.

## Calculation conventions

- Dimensions are in millimetres.
- Areas are in square metres.
- Lengths of edge banding are in metres.
- Currency values use the currency selected in the interface.
- Any estimate that is not a verified cutting plan must be labelled as an estimate.
