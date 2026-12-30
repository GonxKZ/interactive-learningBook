"""El mismo servidor con cada vez más trabajo. Atiende uno en un milisegundo, de media."""

from cola import medias, simula

print("llegan por segundo   ocupado   hay dentro   tarda cada uno   cuenta exacta")
# region: cargas
for llegan in (500, 800, 900, 950, 990):
    _, dentro, tarda = medias(*simula(llegan, 0.001, 300_000))
    exacta = 1 / (1000 - llegan)  # uno entre los que sobran
    print(
        f"{llegan:>18} {llegan / 1000:>9.0%} {dentro:>12.1f}"
        f" {1000 * tarda:>13.1f} ms {1000 * exacta:>12.1f} ms"
    )
# endregion
