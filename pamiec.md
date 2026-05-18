# Pamiec projektu

Ten plik sluzy jako szybka pamiec robocza projektu oraz indeks bazy Obsidian.

## API generowania figur

Skrypty uruchamiane w panelu `Programmable interface` dostaja obiekt `api`.

```js
api.rect(x, y, width, height, options);
api.ellipse(cx, cy, rx, ry, options);
api.line(x1, y1, x2, y2, options);
api.arrow(x1, y1, x2, y2, options);
api.text(x, y, value, options);
api.clear();
```

Opcje obiektu moga zawierac: `fill`, `stroke`, `strokeWidth`, `fontSize`, `rx`.

## Przyklad

```js
api.rect(180, 120, 180, 90, { fill: "#d5f2d6" });
api.text(205, 172, "Generated shape");
api.arrow(360, 165, 500, 165);
```
