"""Transferencias que se confirman mirando si alguien ha estado antes."""
from random import Random

VENTANA = 100          # cuántas confirmaciones de retraso puede haber


class Secuenciador:
    def __init__(self):
        self.version = 0

    def siguiente(self):
        self.version += 1
        return self.version


# region: resolutor
class Resolutor:
    """De sus claves recuerda cuándo se cambió cada una. Ningún valor."""

    def __init__(self):
        self.cambiada = {}

    def admite(self, leida, claves_leidas, claves_escritas, version):
        for clave in claves_leidas:
            if self.cambiada.get(clave, 0) > leida:
                return False             # cambió después de que la leyera
        for clave in claves_escritas:
            self.cambiada[clave] = version
        return True
# endregion


class Almacen:
    """Guarda las versiones de cada cuenta, para leer en el pasado."""

    def __init__(self, cuentas):
        self.versiones = [[(0, 100)] for _ in range(cuentas)]

    def lee(self, cuenta, version):
        return next(valor for v, valor in reversed(self.versiones[cuenta])
                    if v <= version)


# region: confirma
def confirma(sec, resolutores, leida, cuentas):
    """Todos los resolutores tienen que decir que sí."""
    version = sec.siguiente()
    votos = []
    for n, resolutor in enumerate(resolutores):
        suyas = [c for c in cuentas if c % len(resolutores) == n]
        votos.append(resolutor.admite(leida, suyas, suyas, version))
    return version if all(votos) else None
# endregion


def historia(cuentas, cuantos, veces=30_000):
    azar = Random(2021)
    sec, almacen = Secuenciador(), Almacen(cuentas)
    resolutores = [Resolutor() for _ in range(cuantos)]
    rechazadas = sin_motivo = 0
    for _ in range(veces):
        una, otra = azar.sample(range(cuentas), 2)
        leida = max(0, sec.version - azar.randrange(VENTANA))
        saldos = almacen.lee(una, leida), almacen.lee(otra, leida)
        version = confirma(sec, resolutores, leida, (una, otra))
        if version is None:
            rechazadas += 1
            sin_motivo += all(almacen.versiones[c][-1][0] <= leida
                              for c in (una, otra))
            continue
        for cuenta, saldo in ((una, saldos[0] - 1), (otra, saldos[1] + 1)):
            almacen.versiones[cuenta].append((version, saldo))
            del almacen.versiones[cuenta][:-VENTANA - 1]
    total = sum(v[-1][1] for v in almacen.versiones)
    assert total == 100 * cuentas        # no aparece ni falta dinero
    return 100 * rechazadas / veces, 100 * sin_motivo / veces


if __name__ == "__main__":
    print("cuentas      rechazadas     y sin que hubiera cambiado nada")
    print("            1 resolutor      1 resolutor     2 resolutores")
    for cuentas in 100, 1000, 10_000, 100_000:
        una, dos = historia(cuentas, 1), historia(cuentas, 2)
        print(f"{cuentas:7}{una[0]:14.2f} %{una[1]:15.2f} %"
              f"{dos[1]:16.2f} %")
