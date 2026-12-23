"""Un almacén de datos con varias maneras de aislar transacciones."""
from fnmatch import fnmatch


class Espera(Exception):
    """Lo que se pide lo tiene otra transacción."""


class Aborta(Exception):
    """Esta transacción no puede terminar bien."""


def toca(a, b):
    """Si dos claves, o una clave y un patrón, hablan de lo mismo."""
    return fnmatch(a, b) or fnmatch(b, a)


class Cerrojos:
    """Escribe en el sitio. Cada cerrojo es None, 'corto' o 'largo'."""

    def __init__(self, lecturas, busquedas, escrituras, datos):
        self.datos = dict(datos)
        self.dura = {"C": lecturas, "B": busquedas, "X": escrituras}
        self.puestos = []       # (transacción, modo, clave o patrón)
        self.deshacer = {}      # lo que había antes de cada escritura

    # region: pedir
    def pide(self, tx, modo, que):
        if self.dura[modo] is None:
            return
        for otra, el_suyo, clave in self.puestos:
            if otra != tx and "X" in (modo, el_suyo) and toca(que, clave):
                raise Espera(otra)
        if self.dura[modo] == "largo":
            self.puestos.append((tx, modo, que))
    # endregion

    def lee(self, tx, clave):
        self.pide(tx, "C", clave)
        return self.datos.get(clave)

    # region: reserva
    def reserva(self, tx, clave):
        """Lee, y se queda ya con el cerrojo de escribir."""
        self.pide(tx, "X", clave)
        return self.datos.get(clave)
    # endregion

    def busca(self, tx, patron):
        self.pide(tx, "B", patron)
        filas = {k: v for k, v in self.datos.items() if fnmatch(k, patron)}
        for clave in filas:
            self.pide(tx, "C", clave)
        return filas

    def escribe(self, tx, clave, valor):
        self.pide(tx, "X", clave)
        antes = self.deshacer.setdefault(tx, {})
        antes.setdefault(clave, self.datos.get(clave))
        self.datos[clave] = valor

    # region: soltar
    def confirma(self, tx):
        self.deshacer.pop(tx, None)
        self.puestos = [p for p in self.puestos if p[0] != tx]

    def deshaz(self, tx):
        for clave, valor in self.deshacer.get(tx, {}).items():
            if valor is None:
                del self.datos[clave]
            else:
                self.datos[clave] = valor
        self.confirma(tx)
    # endregion


class Marcas(Cerrojos):
    """Cada transacción lleva un número, y todo ocurre en ese orden."""

    def __init__(self, datos):
        super().__init__(None, None, None, datos)
        self.marca = {}                     # la de cada transacción
        self.leido, self.escrito = {}, {}   # la última de cada dato
        self.a_medias = {}                  # quién lo escribe ahora

    # region: marcas
    def llega(self, tx, clave):
        marca = self.marca.setdefault(tx, len(self.marca) + 1)
        if marca < self.escrito.get(clave, 0):
            raise Aborta("lo ha escrito una posterior")
        if self.a_medias.get(clave, tx) != tx:
            raise Espera(self.a_medias[clave])
        return marca

    def lee(self, tx, clave):
        marca = self.llega(tx, clave)
        self.leido[clave] = max(marca, self.leido.get(clave, 0))
        return super().lee(tx, clave)

    def escribe(self, tx, clave, valor):
        marca = self.llega(tx, clave)
        if marca < self.leido.get(clave, 0):
            raise Aborta("la ha leído una posterior")
        self.escrito[clave], self.a_medias[clave] = marca, tx
        super().escribe(tx, clave, valor)
    # endregion

    def busca(self, tx, patron):
        claves = [k for k in self.datos if fnmatch(k, patron)]
        return {clave: self.lee(tx, clave) for clave in claves}

    def confirma(self, tx):
        super().confirma(tx)
        self.a_medias = {k: t for k, t in self.a_medias.items() if t != tx}


class Instantanea:
    """Cada transacción lee lo que estaba confirmado cuando empezó."""

    def __init__(self, datos):
        self.versiones = {k: [(0, v)] for k, v in datos.items()}
        self.reloj = 0
        self.inicio = {}        # cuándo empezó cada transacción
        self.leido = {}         # claves y patrones que ha leído cada una
        self.cambios = {}       # lo que ha escrito y nadie ve todavía

    # region: instantanea
    def ultima(self, clave, hasta):
        """El valor que tenía `clave` en el momento `hasta`."""
        valor = None
        for cuando, v in self.versiones.get(clave, []):
            if cuando <= hasta:
                valor = v
        return valor

    def lee(self, tx, clave):
        inicio = self.inicio.setdefault(tx, self.reloj)
        self.leido.setdefault(tx, set()).add(clave)
        mios = self.cambios.get(tx, {})
        return mios.get(clave, self.ultima(clave, inicio))

    def escribe(self, tx, clave, valor):
        self.inicio.setdefault(tx, self.reloj)
        self.cambios.setdefault(tx, {})[clave] = valor

    def confirma(self, tx):
        cambios = self.cambios.pop(tx, {})
        self.valida(tx, cambios)
        self.reloj += 1
        for clave, valor in cambios.items():
            versiones = self.versiones.setdefault(clave, [])
            versiones.append((self.reloj, valor))
    # endregion

    def busca(self, tx, patron):
        self.leido.setdefault(tx, set()).add(patron)
        inicio = self.inicio.setdefault(tx, self.reloj)
        claves = self.versiones.keys() | self.cambios.get(tx, {}).keys()
        todas = {k: self.cambios.get(tx, {}).get(k, self.ultima(k, inicio))
                 for k in sorted(claves) if fnmatch(k, patron)}
        return {k: v for k, v in todas.items() if v is not None}

    # region: gana-el-primero
    def cambiado_desde(self, tx, claves):
        """Si otra ha confirmado algo de `claves` desde que empezó."""
        return any(versiones[-1][0] > self.inicio[tx]
                   for clave, versiones in self.versiones.items()
                   if any(toca(clave, c) for c in claves))

    def valida(self, tx, cambios):
        if self.cambiado_desde(tx, cambios):
            raise Aborta("otra ha escrito lo mismo y ha confirmado antes")
    # endregion

    def deshaz(self, tx):
        self.cambios.pop(tx, None)
        self.leido.pop(tx, None)

    @property
    def datos(self):
        ahora = {k: self.ultima(k, self.reloj) for k in self.versiones}
        return {k: v for k, v in ahora.items() if v is not None}


class Optimista(Instantanea):
    """No espera a nadie, y al terminar mira si ha leído algo viejo."""

    # region: optimista
    def valida(self, tx, cambios):
        if self.cambiado_desde(tx, self.leido.get(tx, ())):
            raise Aborta("lo que había leído ya no es lo que hay")
    # endregion


class InstantaneaSerializable(Instantanea):
    """Una instantánea que apunta quién ha leído lo que otra cambia."""

    def __init__(self, datos):
        super().__init__(datos)
        self.escrito = {}       # claves que ha escrito cada una
        self.fin = {}           # cuándo confirmó
        self.flechas = set()    # (a, b): a no vio lo que escribió b

    # region: flechas
    def a_la_vez(self, a, b):
        """Si ninguna había confirmado cuando empezó la otra."""
        return (self.fin.get(a, self.reloj + 1) > self.inicio[b]
                and self.fin.get(b, self.reloj + 1) > self.inicio[a])

    def apunta(self, lectora, escritora):
        if self.a_la_vez(lectora, escritora):
            self.flechas.add((lectora, escritora))
        salen = {a for a, _ in self.flechas}
        llegan = {b for _, b in self.flechas}
        if salen & llegan:
            raise Aborta("a una le llega una flecha y le sale otra")

    def al_leer(self, tx, que):
        for otra, claves in self.escrito.items():
            if otra != tx and any(toca(que, c) for c in claves):
                self.apunta(tx, otra)

    def al_escribir(self, tx, clave):
        for otra, leidas in self.leido.items():
            if otra != tx and any(toca(clave, c) for c in leidas):
                self.apunta(otra, tx)
    # endregion

    def lee(self, tx, clave):
        valor = super().lee(tx, clave)
        self.al_leer(tx, clave)
        return valor

    def busca(self, tx, patron):
        filas = super().busca(tx, patron)
        self.al_leer(tx, patron)
        return filas

    def escribe(self, tx, clave, valor):
        super().escribe(tx, clave, valor)
        self.escrito.setdefault(tx, set()).add(clave)
        self.al_escribir(tx, clave)

    def confirma(self, tx):
        super().confirma(tx)
        self.fin[tx] = self.reloj

    def deshaz(self, tx):
        super().deshaz(tx)
        self.escrito.pop(tx, None)
        self.flechas = {f for f in self.flechas if tx not in f}
