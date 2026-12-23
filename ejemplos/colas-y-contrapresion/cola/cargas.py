"""El mismo servidor con cada vez más trabajo. Atiende uno en un milisegundo, de media."""

from cola import medias, simula

print("llegan por segundo   ocupado   hay dentro   tarda cada uno")
# region: cargas
for llegan in (500, 800, 900, 950, 990):
    _, dentro, tarda = medias(*simula(llegan, 0.001, 300_000))
    print(f"{llegan:>18} {llegan / 1000:>9.0%} {dentro:>12.1f} {1000 * tarda:>13.1f} ms")
# endregion
