"""La mochila, con repetición y sin ella, y lo que cuesta."""

# region: datos
CABEN = 10                                       # kilos
COSAS = [(6, 30), (3, 14), (4, 16), (2, 9)]      # kilos, euros
# endregion


# region: una-fila
def mochila(caben, cosas, repetir):
    mejor = [0] * (caben + 1)       # con w kilos libres, lo más que cabe
    casillas = 0
    for pesa, vale in cosas:
        sitios = range(pesa, caben + 1)
        for w in sitios if repetir else reversed(sitios):
            mejor[w] = max(mejor[w], mejor[w - pesa] + vale)
            casillas += 1
    return mejor[caben], casillas
# endregion


# region: con-memoria
def solo_lo_que_hace_falta(caben, cosas):
    """La misma, con repetición, apuntando solo lo que se pregunta."""
    sabidas = {0: 0}
    porver = [caben]
    while porver:
        w = porver[-1]
        faltan = [w - pesa for pesa, _ in cosas
                  if pesa <= w and w - pesa not in sabidas]
        if faltan:
            porver += faltan
        else:
            sabidas[w] = max((sabidas[w - pesa] + vale
                              for pesa, vale in cosas if pesa <= w),
                             default=0)
            porver.pop()
    return sabidas[caben], len(sabidas)
# endregion


print(f"{'':10}{'sin repetir':>24}{'repitiendo':>24}")
for unidad, por in ("kilos", 1), ("gramos", 1000), ("miligramos", 10**6):
    cosas = [(pesa * por, vale) for pesa, vale in COSAS]
    fila = f"{unidad:10}"
    for repetir in False, True:
        vale, casillas = mochila(CABEN * por, cosas, repetir)
        fila += f"{vale:5} € {casillas:10,} casillas".replace(",", " ")
    print(fila)
    if por <= 1000:
        vale, sabidas = solo_lo_que_hace_falta(CABEN * por, cosas)
        print(f"{'':34}{'con memoria':>12}{vale:5} €"
              f"{sabidas:4} subproblemas")
