"""Las tres pasadas de ARIES sobre el registro del motor."""

from motor import Motor
from registro import MIDE, Clase, descodifica, suma_de, vale

CAMBIOS = Clase.CAMBIO, Clase.COMPENSA


# region: analisis
def analiza(motor):
    """Del último punto de control al final. Rellena las dos tablas."""
    disco, activas, sucias = motor.disco, motor.activas, motor.sucias
    lsn = int.from_bytes(disco.lee("registro", 0, 8), "little") or MIDE
    if lsn > MIDE:
        motor.suma = suma_de(disco.lee("registro", lsn - MIDE, MIDE))
    while vale(datos := disco.lee("registro", lsn, MIDE), motor.suma):
        r = descodifica(datos)
        match r.clase:
            case Clase.CAMBIO | Clase.COMPENSA:
                activas[r.tx] = lsn
                sucias.setdefault(r.pagina, lsn)
            case Clase.CONFIRMA | Clase.FIN:
                activas.pop(r.tx, None)
            case Clase.ACTIVA:
                activas[r.tx] = r.anterior
            case Clase.SUCIA:
                sucias[r.pagina] = min(r.sigue, sucias.get(r.pagina, lsn))
        motor.suma = suma_de(datos)
        lsn += MIDE
    motor.fin = motor.seguro = lsn
# endregion


# region: rehacer
def rehaz(motor):
    """Hacia delante, y todo, también lo que luego habrá que deshacer."""
    sucias, motor.sucias = motor.sucias, {}
    lsn = min(sucias.values(), default=motor.fin)
    while lsn < motor.fin:
        r = motor.lee(lsn)
        if r.clase in CAMBIOS and lsn >= sucias.get(r.pagina, motor.fin):
            if motor.pagina(r.pagina).lsn < lsn:  # si no, ya lo tiene
                motor.aplica(lsn, r.pagina, r.hueco, r.nuevo - r.viejo)
        lsn += MIDE
# endregion


# region: deshacer
def deshaz_perdedoras(motor):
    """Hacia atrás, siempre el cambio más reciente de los que quedan."""
    quedan = dict(motor.activas)
    while quedan:
        tx = max(quedan, key=quedan.get)
        quedan[tx] = motor.deshaz(quedan[tx])
        if not quedan[tx]:
            motor.apunta(Clase.FIN, tx)
            del quedan[tx], motor.activas[tx]
# endregion


def recupera(disco, motor=Motor, rehaz=rehaz, caben=2):
    nuevo = motor(disco, caben)
    analiza(nuevo)
    rehaz(nuevo)
    deshaz_perdedoras(nuevo)
    nuevo.punto()
    return nuevo
