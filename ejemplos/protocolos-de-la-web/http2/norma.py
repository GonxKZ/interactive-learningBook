"""Las tres peticiones del apéndice C.4 del RFC 7541, con mis octetos y con los suyos."""

from hpack import Tabla

COMUNES = [(":method", "GET"), (":scheme", "http"), (":path", "/"), (":authority", "www.example.com")]
SEGURAS = [
    (":method", "GET"),
    (":scheme", "https"),
    (":path", "/index.html"),
    (":authority", "www.example.com"),
    ("custom-key", "custom-value"),
]
PETICIONES = [
    (COMUNES, "828684418cf1e3c2e5f23a6ba0ab90f4ff"),
    ([*COMUNES, ("cache-control", "no-cache")], "828684be5886a8eb10649cbf"),
    (SEGURAS, "828785bf408825a849e95ba97d7f8925a849e95bb8e8b4bf"),
]

yo, el_otro = Tabla(), Tabla()
for numero, (cabeceras, norma) in enumerate(PETICIONES, 1):
    mios = b"".join(yo.escribir(cabeceras))
    leidas = [cabecera for cabecera, _ in el_otro.leer(mios)]
    sin_apretar = sum(len(n) + len(v) for n, v in cabeceras)
    print(
        f"petición {numero}: {sin_apretar:3} letras en {len(mios):2} octetos, "
        f"iguales a los de la norma: {mios.hex() == norma}, "
        f"y al leerlos sale lo mismo: {leidas == cabeceras}"
    )
print(f"la tabla que crece tiene {len(yo.nuevas)} cabeceras y ocupa {yo.ocupa()}")
