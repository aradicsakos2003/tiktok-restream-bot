# Számológép

Modern, reszponzív magyar nyelvű webes számológép **Alap** és **Tudományos** móddal, billentyűzet-támogatással, világos/sötét témával és előzménylistával.

## Fájlok

- `index.html` – A felhasználói felület szerkezete
- `styles.css` – Stílusok és világos/sötét téma
- `calculator.js` – Biztonságos matematikai kifejezés-kiértékelő motor (`eval` nélkül)
- `app.js` – Felületi logika, billentyűzet-kezelés és előzmények
- `calculator.test.js` – Egységtesztek a számítási motorhoz

## Használat

Nyisd meg az `index.html` fájlt közvetlenül a böngésződben, vagy indíts egy helyi szervert a projekt mappájából:

```bash
python3 -m http.server 8080
```

Majd nyisd meg a `http://localhost:8080` címet.

## Tesztek futtatása

```bash
node --test calculator.test.js
```
