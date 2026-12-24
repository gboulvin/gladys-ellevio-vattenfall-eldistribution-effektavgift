# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-10

### Added

- First version of the Ellevio integration, created from the Gladys JavaScript template.
- Local estimate of the Swedish effektavgift: average of the highest daily hourly peaks of the month, night weighting, tariff per kW, published on an `Effektavgift` device (Sweden only).
- Scene actions `record_power` and `get_estimate`, scene triggers `power_threshold_exceeded` and `monthly_peak_increased`, and the `peaks_overview` dashboard widget.
- Descriptions and texts in English, French, German and Spanish.

### Changed

- The SDK is at its latest version (0.16.1).

### Removed

- The demo devices, weather driver and demo scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-ellevio-vattenfall-eldistribution-effektavgift/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-ellevio-vattenfall-eldistribution-effektavgift/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-ellevio-vattenfall-eldistribution-effektavgift/releases/tag/v1.1.0
