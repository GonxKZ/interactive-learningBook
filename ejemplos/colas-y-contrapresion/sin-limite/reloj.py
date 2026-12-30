"""Un productor y un consumidor con relojes exactos, sin nada al azar."""

# Con el segundo partido en 18 000 trozos salen enteras las tres cuentas:
SEGUNDO = 18_000
ATENDER = 18  # 1000 por segundo


# region: reloj
def cada(por_segundo):
    """Cada cuántos trozos de segundo llega uno."""
    return SEGUNDO // por_segundo


def atiende(llegadas):
    """Cuándo sale cada uno, si se atienden por orden y de uno en uno."""
    libre = 0
    for llegada in llegadas:
        libre = max(libre, llegada) + ATENDER
        yield llegada, libre
# endregion
