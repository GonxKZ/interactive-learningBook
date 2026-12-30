"""Una fila de rombos: cada celda avisa a dos, y las dos avisan a la siguiente."""

def avisando(rombos):
    """Cuántas cuentas se rehacen si cada celda avisa en cuanto cambia."""
    if rombos == 0:
        return 0
    cuentas = 0
    for _ in ("arriba", "abajo"):
        cuentas += 1                          # la celda del medio
        cuentas += 1 + avisando(rombos - 1)   # la del final, y lo que viene detrás
    return cuentas

def por_orden(rombos):
    return 3 * rombos

for rombos in (1, 2, 10, 20):
    print(f"rombos en fila: {rombos:2}  cuentas avisando: {avisando(rombos):7}  por orden: {por_orden(rombos)}")
