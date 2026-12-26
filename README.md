# Filament Swatch Library

Permanent mobile page for QR codes printed on filament swatches.

Each swatch keeps a stable URL: `/#<id>`. Example: `/#1`.

`/#01` and `/?id=1` open the same card as `/#1`.

## Edit a spool

Change `swatches.json` on `main`. Do not change a swatch `id` after its QR code is printed.

Fields:

- `id` — stable string, such as `"1"`
- `brand`, `material`, `color`, `finish`
- `swatchHex` — optional preview color
- `diameterMm`, `diameterToleranceMm`
- `weight`
- `manufacturerNozzleTemp`, `manufacturerBedTemp`
- `vendor`, `reorderUrl` — the Reorder button shows only when `reorderUrl` is set
- `p1sSettings`: `nozzleTemp`, `bedTemp`, `plate`, `amsSlot`, `profile`, `notes`
- `notes`, `updatedAt`

Leave a field as `""` when it is unknown. Do not invent specs.

## Local check

Open `index.html` through a static server so `swatches.json` can load:

```bash
python3 -m http.server 8080
```
