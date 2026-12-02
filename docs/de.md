# Vandebron

Dynamischer Stromvertrag: Stundenpreise Ihres Vandebron-Vertrags.

## Installation

Öffnen Sie in Gladys **Integrationen**, dann den Store für externe Integrationen, suchen Sie **Vandebron** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Vandebron veröffentlicht keine offene API. Die Integration liest den stündlichen Day-Ahead-Marktpreis über die öffentliche EnergyZero-API (ohne Konto und Schlüssel, nur Niederlande) und berechnet Ihren Preis: `(Marktpreis + Aufschlag + Energiesteuer) × (1 + MwSt)`. Geben Sie im Reiter **Konfiguration** den Aufschlag des Anbieters, die Energiesteuer und die MwSt Ihres Vertrags (EUR/kWh ohne MwSt), die Schwelle für niedrige Preise und das Aktualisierungsintervall ein. Die Schaltfläche **Preisdienst testen** prüft die Verbindung. Prüfen Sie die Beträge anhand Ihres Vertrags: Es sind Schätzungen, keine Rechnung.

## Nutzung

Das Gerät **Vandebron dynamic electricity** liefert drei Sensoren mit Verlauf: aktueller Preis, Preis der nächsten Stunde und Durchschnitt der nächsten 24 Stunden.

## Szenen und Dashboards

- Auslöser **Preis unter Schwelle**: wird einmal ausgelöst, wenn der aktuelle Preis unter Ihre Schwelle fällt (Variablen `price` und `threshold`). Praktisch für Waschmaschine oder Autoladen.
- Aktion **Stundenpreis abrufen**: liefert den Preis einer kommenden Stunde und ob er der günstigste der nächsten 24 Stunden ist.
- Aktion **Preise aktualisieren**: liest die Preise sofort neu.
- Widget **Strompreise**: aktueller und nächster Preis, 24-Stunden-Verlauf, günstigste und teuerste Stunde (UTC), Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-vandebron/issues).
