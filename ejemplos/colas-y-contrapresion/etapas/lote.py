"""Tratar varios sucesos de una vez. Preparar cada tanda cuesta 4 ms, y cada suceso, medio."""

print("en cada tanda   por segundo   tarda la tanda")
# region: lote
for lote in (1, 2, 5, 10, 20, 100):
    tarda = 4 + 0.5 * lote
    print(f"{lote:>13} {1000 * lote / tarda:>13.0f} {tarda:>13.1f} ms")
# endregion
