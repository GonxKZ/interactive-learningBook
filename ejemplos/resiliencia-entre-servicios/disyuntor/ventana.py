"""Un disyuntor con ventana y varias pruebas, y un reloj de mentira."""

import sys


# region: disyuntor
class Abierto(Exception):
    """No se ha llamado."""


class Disyuntor:
    def __init__(self, reloj, fallos=3, ventana=10, pausa=30, pruebas=2):
        self.reloj = reloj
        self.fallos, self.ventana = fallos, ventana
        self.pausa, self.pruebas = pausa, pruebas
        self.estado = "cerrado"
        self.cuando = []             # las horas de los últimos fallos
        self.hasta = 0               # cuándo se acaba la pausa
        self.bien = 0                # pruebas seguidas que han salido bien

    def llama(self, operacion):
        ahora = self.reloj()
        if self.estado == "abierto" and ahora >= self.hasta:
            self.estado, self.bien = "medio abierto", 0
        if self.estado == "abierto":
            raise Abierto
        try:
            resultado = operacion()
        except Exception:
            self.sale_mal(self.reloj())
            raise
        self.sale_bien()
        return resultado

    def sale_mal(self, ahora):
        self.cuando = [t for t in self.cuando if ahora - t < self.ventana]
        self.cuando.append(ahora)
        if self.estado == "medio abierto" or len(self.cuando) >= self.fallos:
            self.estado, self.hasta = "abierto", ahora + self.pausa
            self.cuando = []

    def sale_bien(self):
        if self.estado == "medio abierto":
            self.bien += 1
            if self.bien == self.pruebas:
                self.estado = "cerrado"
# endregion


# region: pruebas
def historia(sucesos):
    """Cada suceso es una hora y si el servicio contesta."""
    ahora = 0
    llamadas = 0

    def servicio():
        nonlocal llamadas
        llamadas += 1
        if not contesta:
            raise ConnectionError

    d = Disyuntor(reloj=lambda: ahora)
    estados = []
    for ahora, contesta in sucesos:
        try:
            d.llama(servicio)
        except (Abierto, ConnectionError):
            pass
        estados.append(d.estado)
    return estados, llamadas


MAL, BIEN = False, True
abrir = [(1, MAL), (2, MAL), (3, MAL)]

PRUEBAS = {
    "tres fallos juntos lo abren":
        (abrir, "abierto", 3),
    "tres fallos separados no":
        ([(1, MAL), (8, MAL), (15, MAL)], "cerrado", 3),
    "abierto no llama":
        ([*abrir, (4, BIEN), (32, BIEN)], "abierto", 3),
    "la pausa deja probar":
        ([*abrir, (33, BIEN)], "medio abierto", 4),
    "una prueba mala lo vuelve a abrir":
        ([*abrir, (33, BIEN), (34, MAL)], "abierto", 5),
    "y la pausa empieza otra vez":
        ([*abrir, (33, MAL), (62, BIEN)], "abierto", 4),
    "dos pruebas buenas lo cierran":
        ([*abrir, (33, BIEN), (34, BIEN)], "cerrado", 5),
}
# endregion

mal = 0
for nombre, (sucesos, final, llamadas) in PRUEBAS.items():
    estados, hechas = historia(sucesos)
    bien = estados[-1] == final and hechas == llamadas
    mal += not bien
    print("bien" if bien else "MAL ", nombre)
sys.exit(mal)
