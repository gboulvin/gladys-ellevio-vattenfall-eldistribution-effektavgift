# Ellevio / Vattenfall Eldistribution (effektavgift)

Schätzt die schwedische **Leistungsgebühr** (_effektavgift_) des laufenden Monats. Die Gebühr ist ein Preis pro kW mal der Mittelwert Ihrer höchsten Stundenspitzen des Monats, eine pro Tag. Manche Netzbetreiber, etwa Ellevio, zählen die Nachtstunden (22-6 Uhr) nur zur Hälfte.

## Funktionsweise

Keine öffentliche API liefert die Zahlen des Netzbetreibers: Die Integration berechnet die Schätzung lokal aus der Leistung Ihres Haushalts. Speisen Sie sie mit der Szenenaktion **Hausleistung erfassen** (zum Beispiel jede Minute, aus der Leistung Ihres Zählers). Sie mittelt die Werte pro Ortsstunde (Stockholmer Zeit), behält die höchste Spitze jedes Tages und mittelt die höchsten.

## Konfiguration

- **Tarif**: SEK pro kW und Monat laut Netzrechnung (der Standardwert ist nur ein Beispiel).
- **Anzahl gemittelter Spitzen**: 3 bei Ellevio.
- **Nachtgewichtung**, **Nachtbeginn / -ende**: Ellevio zählt 22-6 Uhr mit 0,5; 1 bedeutet keine Gewichtung.
- **Warnschwelle**: gewichtete Stundenleistung, ab der der Alarm auslöst.

Die Integration legt ein Gerät **Effektavgift** an, mit mittlerer Stundenleistung, Spitzenmittel des Monats und geschätzter Gebühr (SEK). Die Werte sind Schätzungen: Maßgeblich ist Ihre Rechnung.

## Szenen und Dashboards

- Aktionen: **Hausleistung erfassen** (Ausgaben: Stundenmittel, Spitzenmittel, Gebühr) und **Gebührenschätzung abrufen**.
- Auslöser: **Leistungsschwelle überschritten** (einmal pro Stunde) und **Monatsspitze gestiegen**.
- Widget **Leistungsgebühr**: Spitzenmittel, geschätzte Gebühr, höchste Tagesspitzen und eine Schaltfläche zum Aktualisieren.
