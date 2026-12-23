"""Los niveles de aislamiento y los demás protocolos, por su nombre."""
from functools import partial

from almacen import (Cerrojos, Instantanea, InstantaneaSerializable,
                     Marcas, Optimista)

# region: niveles
CORTO, LARGO = "corto", "largo"
NIVELES = {     # cerrojos de:  lecturas  búsquedas  escrituras
    "nada": partial(Cerrojos, None, None, None),
    "RU": partial(Cerrojos, None, None, LARGO),
    "RC": partial(Cerrojos, CORTO, CORTO, LARGO),
    "RR": partial(Cerrojos, LARGO, CORTO, LARGO),
    "SI": Instantanea,
    "2PL": partial(Cerrojos, LARGO, LARGO, LARGO),
    "SSI": InstantaneaSerializable,
}
# endregion

PROTOCOLOS = {
    "sin cerrojos": NIVELES["nada"],
    "cerrojos cortos": partial(Cerrojos, CORTO, CORTO, CORTO),
    "dos fases": NIVELES["2PL"],
    "marcas de tiempo": Marcas,
    "optimista": Optimista,
    "instantánea": Instantanea,
    "SSI": InstantaneaSerializable,
}
