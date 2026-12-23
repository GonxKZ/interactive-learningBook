"""Una base de datos de cuentas que sobrevive a los cortes de luz."""

import struct

from registro import MIDE, Apunte, Clase, codifica, descodifica, suma_de

SALDOS = 2                              # por página
PAGINA = struct.Struct("<Q" + "q" * SALDOS)


class Pagina:
    def __init__(self, datos):
        self.lsn, *self.saldos = PAGINA.unpack(datos)

    def bytes(self):
        return PAGINA.pack(self.lsn, *self.saldos)


class Motor:
    def __init__(self, disco, caben=2):
        self.disco, self.caben = disco, caben
        self.memoria = {}       # las páginas que están en memoria
        self.sucias = {}        # página → primer LSN que le falta al disco
        self.activas = {}       # transacción → su último LSN
        self.pendientes = []    # apuntes que aún no están en el disco
        self.fin = self.seguro = MIDE
        self.suma = 0

    # region: cambiar
    def apunta(self, clase, tx=0, **campos):
        lsn, self.fin = self.fin, self.fin + MIDE
        apunte = Apunte(clase, tx, self.activas.get(tx, 0), **campos)
        self.pendientes.append((lsn, apunte))
        return lsn

    def suma_a(self, tx, cuenta, cuanto):
        numero, hueco = divmod(cuenta, SALDOS)
        saldo = self.pagina(numero).saldos[hueco]
        lsn = self.apunta(Clase.CAMBIO, tx, pagina=numero, hueco=hueco,
                          viejo=saldo, nuevo=saldo + cuanto)
        self.activas[tx] = lsn
        self.aplica(lsn, numero, hueco, cuanto)

    def aplica(self, lsn, numero, hueco, cuanto):
        pagina = self.pagina(numero)
        pagina.saldos[hueco] += cuanto
        pagina.lsn = lsn
        self.sucias.setdefault(numero, lsn)
    # endregion

    # region: reglas
    def asegura(self, lsn):
        """El registro llega al disco, en orden, por lo menos hasta ese."""
        if lsn < self.seguro:
            return
        for sitio, apunte in self.pendientes:
            datos = codifica(apunte, self.suma)
            self.disco.escribe("registro", sitio, datos)
            self.suma = suma_de(datos)
        self.disco.sincroniza("registro")
        self.pendientes, self.seguro = [], self.fin

    def echa(self, numero):
        """Una página vuelve a su sitio, y antes que ella sus apuntes."""
        pagina = self.memoria[numero]
        self.asegura(pagina.lsn)
        self.disco.escribe("datos", numero * PAGINA.size, pagina.bytes())
        self.disco.sincroniza("datos")
        self.sucias.pop(numero, None)

    def confirma(self, tx):
        self.asegura(self.apunta(Clase.CONFIRMA, tx))
        del self.activas[tx]
    # endregion

    def pagina(self, numero):
        """La trae del disco si no está, y si no hay sitio echa a otra."""
        if numero in self.memoria:
            # Va al final, con las que se han usado hace menos.
            self.memoria[numero] = self.memoria.pop(numero)
        else:
            if len(self.memoria) == self.caben:
                vieja = next(iter(self.memoria))
                if vieja in self.sucias:
                    self.echa(vieja)
                del self.memoria[vieja]
            sitio = numero * PAGINA.size
            self.memoria[numero] = Pagina(
                self.disco.lee("datos", sitio, PAGINA.size))
        return self.memoria[numero]

    def lee(self, lsn):
        for sitio, apunte in self.pendientes:
            if sitio == lsn:
                return apunte
        return descodifica(self.disco.lee("registro", lsn, MIDE))

    # region: deshacer
    def deshaz(self, lsn):
        """Deshace un cambio y lo apunta. Devuelve cuál toca después."""
        r = self.lee(lsn)
        if r.clase == Clase.COMPENSA:
            return r.sigue
        nuevo = self.apunta(Clase.COMPENSA, r.tx, pagina=r.pagina,
                            hueco=r.hueco, viejo=r.nuevo, nuevo=r.viejo,
                            sigue=r.anterior)
        self.activas[r.tx] = nuevo
        self.aplica(nuevo, r.pagina, r.hueco, r.viejo - r.nuevo)
        return r.anterior

    def aborta(self, tx):
        lsn = self.activas[tx]
        while lsn:
            lsn = self.deshaz(lsn)
        self.apunta(Clase.FIN, tx)
        del self.activas[tx]
    # endregion

    # region: punto
    def punto(self):
        """Apunta las dos tablas. No escribe ninguna página."""
        inicio = self.apunta(Clase.PUNTO)
        for tx in self.activas:
            self.apunta(Clase.ACTIVA, tx)  # `anterior` es su último LSN
        for numero, lsn in self.sucias.items():
            self.apunta(Clase.SUCIA, pagina=numero, sigue=lsn)
        self.asegura(self.apunta(Clase.FIN_PUNTO))
        self.disco.escribe("registro", 0, inicio.to_bytes(8, "little"))
        self.disco.sincroniza("registro")
    # endregion
