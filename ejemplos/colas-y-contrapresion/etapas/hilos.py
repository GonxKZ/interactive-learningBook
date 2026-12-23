"""Una etapa de SEDA con el controlador de hilos. Cada suceso espera 40 ms al disco."""

import sys

TARDA = 40  # milisegundos


# region: etapa
class Etapa:
    def __init__(self):
        self.cola, self.hilos, self.parados_desde = 0, [0], [None]

    def llega(self):
        self.cola += 1

    def avanza(self, ahora):
        """Los hilos que estén libres cogen lo que haya."""
        for i, libre in enumerate(self.hilos):
            if libre > ahora:
                continue
            if self.cola:
                self.cola -= 1
                self.hilos[i], self.parados_desde[i] = ahora + TARDA, None
            elif self.parados_desde[i] is None:
                self.parados_desde[i] = ahora
# endregion


# region: controla
def controla(etapa, ahora):
    """Cada dos segundos mira la cola. Los números son los del artículo."""
    if etapa.cola > 100 and len(etapa.hilos) < 20:
        etapa.hilos.append(ahora)
        etapa.parados_desde.append(None)
    for i in reversed(range(1, len(etapa.hilos))):
        desde = etapa.parados_desde[i]
        if desde is not None and ahora - desde > 5000:
            del etapa.hilos[i], etapa.parados_desde[i]
# endregion


por_segundo = int(sys.argv[1])
etapa, llegados = Etapa(), 0
print("segundo   hilos   en la cola")
for ahora in range(120_001):
    # La primera mitad con mucho trabajo, y el resto con la décima parte.
    ritmo = por_segundo if ahora < 60_000 else por_segundo / 10
    llegados += ritmo / 1000
    while llegados >= 1:
        etapa.llega()
        llegados -= 1
    etapa.avanza(ahora)
    if ahora % 2000 == 0:
        controla(etapa, ahora)
    if ahora in (0, 10_000, 20_000, 30_000, 40_000, 59_999, 80_000, 120_000):
        print(f"{round(ahora / 1000):>7} {len(etapa.hilos):>7} {etapa.cola:>12}")
