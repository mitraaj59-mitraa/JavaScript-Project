# RateWise – Currency Exchange Rate Converter

A responsive currency-converter web project based on the shared project-handbook screenshots.

## Features
- Latest available exchange-rate lookup using the Frankfurter public API
- Currency conversion and swap
- Historical trend chart for 30, 90 and 365 days
- Rate date and source display
- Local cache fallback when the network is unavailable
- Manual exchange-rate override
- Watchlist saved in browser localStorage
- Recent conversion history saved in browser localStorage
- Quick amount buttons and locale-aware currency formatting
- Responsive desktop and mobile layout

## Requirements
- A computer with a modern browser
- Internet connection for API data and Chart.js CDN
- VS Code is recommended but not required

## How to run
1. Extract the ZIP file.
2. Open the `currency-exchange-rate-converter` folder in VS Code.
3. Open `index.html` in a browser.
4. For the best local development experience, install the VS Code **Live Server** extension, right-click `index.html`, and select **Open with Live Server**.

No npm install or build command is required.

## API
This project uses the public Frankfurter API:
- Latest rates: `https://api.frankfurter.dev/v1/latest`
- Historical rates: `https://api.frankfurter.dev/v1/{start}..{end}`

The API provides reference exchange rates and may not update on weekends or public holidays. These rates are not guaranteed bank, card, or money-transfer transaction rates.

## Project structure
```text
currency-exchange-rate-converter/
├── index.html
├── style.css
├── app.js
└── README.md
```

## Viva explanation
**Project title:** Currency Exchange Rate Converter

**Objective:** To convert an amount from one currency to another using exchange-rate data, show historical rate movement, and let users save frequently used currency pairs.

**Technologies:** HTML for page structure, CSS for styling and responsive layout, JavaScript for conversion/API/localStorage logic, Chart.js for the trend chart, and Frankfurter API for exchange-rate data.

**How it works:**
1. The user enters an amount and selects source and target currencies.
2. JavaScript requests the latest available rate from the API.
3. The conversion is calculated as `converted amount = entered amount × exchange rate`.
4. The result, rate date and source are displayed.
5. Historical data is requested to draw the selected trend chart.
6. Watchlist and conversion history are stored in browser localStorage.

**Important limitation:** The application displays indicative reference rates. It does not execute payments or guarantee the exact rate offered by a bank.
