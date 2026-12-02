# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-02

### Added

- First version of the Vandebron integration, created from the Gladys JavaScript template.
- Dynamic electricity contract: current, next hour and 24 h average prices (market price from EnergyZero plus your markup, energy tax and VAT).
- `price_below_threshold` scene trigger, `get_price` and `refresh_prices` scene actions, `prices` dashboard widget, `test_prices` configuration action.
- Manifest texts and documentation in English, French, German and Spanish; Netherlands only (`countries`), cloud transport.

### Removed

- The template demo devices, weather driver and their tests.

[Unreleased]: https://github.com/gboulvin/gladys-vandebron/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-vandebron/releases/tag/v1.1.0
