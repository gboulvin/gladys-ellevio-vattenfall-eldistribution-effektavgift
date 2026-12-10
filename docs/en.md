# Ellevio / Vattenfall Eldistribution (effektavgift)

Estimates the Swedish **power-based grid fee** (_effektavgift_) of the month in progress. The fee is a price per kW times the average of your highest hourly peaks of the month, one per day. Some operators, like Ellevio, count the night hours (22:00-06:00) at half.

## How it works

No public API gives access to the grid operator's figures: the integration computes the estimate itself, locally, from your household power. Feed it with the **Record household power** scene action (for example every minute, from the power of your meter), and it averages the readings per local hour (Stockholm time), keeps the highest peak of each day and averages the highest ones.

## Configuration

- **Tariff**: SEK per kW and month, from your grid invoice (the default is only an example).
- **Number of peaks averaged**: 3 at Ellevio.
- **Night weighting**, **night start / end**: Ellevio counts 22:00-06:00 at 0.5; use 1 for no weighting.
- **Alert threshold**: weighted hourly power that fires the alert trigger.

The integration creates one device, **Effektavgift**, with the hourly mean power, the monthly peak average and the estimated fee (SEK). The figures are estimates: your invoice remains the reference.

## Scenes and dashboards

- Actions: **Record household power** (outputs hourly mean, peak average, fee) and **Get the fee estimate**.
- Triggers: **Power threshold exceeded** (once per hour) and **Monthly peak increased**.
- Widget **Power fee**: peak average, estimated fee, highest daily peaks and a refresh button.
