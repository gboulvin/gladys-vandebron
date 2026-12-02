# Vandebron

Dynamic electricity contract: hourly prices of your Vandebron contract.

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **Vandebron** and click **Install**. Wait for the container to start.

## Configuration

Vandebron publishes no open API. The integration reads the hourly day-ahead market price from the public EnergyZero API (no account, no key, Netherlands only) and computes your price: `(market price + markup + energy tax) × (1 + VAT)`. In the **Configuration** tab, enter the supplier markup, the energy tax and the VAT of your contract (EUR/kWh excluding VAT), the low price threshold and the refresh interval. The **Test the price service** button checks the connection. Check the amounts against your contract: they are estimates, not your invoice.

## Usage

The **Vandebron dynamic electricity** device shows three sensors with history: current price, next hour price and the average of the next 24 hours.

## Scenes and dashboards

- Trigger **Price below threshold**: fires once when the current price goes under your threshold (variables `price` and `threshold`). Handy to start the washing machine or charge a car.
- Action **Get an hourly price**: returns the price of an upcoming hour and whether it is the cheapest of the next 24 hours.
- Action **Refresh the prices**: reads the prices again now.
- Widget **Electricity prices**: current and next price, 24 hour chart, cheapest and priciest hours (UTC), refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-vandebron/issues).
