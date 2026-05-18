# Figury startowe

## Komorka krystaliczna

```js
api.rect(230, 160, 220, 220, { fill: "none" });
api.ellipse(230, 160, 18, 18, { fill: "#d5f2d6" });
api.ellipse(450, 160, 18, 18, { fill: "#d5f2d6" });
api.ellipse(230, 380, 18, 18, { fill: "#d5f2d6" });
api.ellipse(450, 380, 18, 18, { fill: "#d5f2d6" });
api.ellipse(340, 270, 18, 18, { fill: "#f4d2e7" });
api.line(230, 160, 450, 380);
api.line(450, 160, 230, 380);
```

## Prosty diagram przemienny

```js
api.rect(160, 120, 120, 70);
api.rect(480, 120, 120, 70);
api.rect(160, 360, 120, 70);
api.rect(480, 360, 120, 70);
api.text(198, 164, "A");
api.text(518, 164, "B");
api.text(198, 404, "C");
api.text(518, 404, "D");
api.arrow(280, 155, 480, 155);
api.arrow(220, 190, 220, 360);
api.arrow(540, 190, 540, 360);
api.arrow(280, 395, 480, 395);
```
