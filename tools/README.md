# Figur-Werkzeuge

Die Übungsfigur ist ein MakeHuman-Basismodell (CC0), athletisch eingestellt, mit geglättetem, gesichtslosem Kopf.

- `build.py <makehuman/data> <out.json>`: erzeugt Mesh, Skelett und Skin-Gewichte (`figure/figure.json`).
- `lines.py`: projiziert die gezeichneten Muskellinien auf den Körper und hängt sie an `figure.json` an.

Quelle der Daten: https://github.com/makehumancommunity/makehuman (Ordner `makehuman/data/3dobjs`, `rigs`, `targets/macrodetails`).

`figure/test.html` zeigt die Testanimation (dynamischer Ausfallschritt), gerendert mit Three.js als Linienzeichnung.
