"""El algoritmo de Cheney con objetos de distinto tamaño. La primera celda dice cuánto mide el objeto, y las demás son referencias."""

memoria = [None] * 40
nombres = {}
libre = 0


def pide(nombre, *campos):
    global libre
    sitio = libre
    memoria[sitio : sitio + 1 + len(campos)] = [1 + len(campos), *campos]
    nombres[sitio] = nombre
    libre += 1 + len(campos)
    return sitio


def lleva(viejo):
    global libre
    if viejo is None:
        return None
    if memoria[viejo] < 0:  # la dirección nueva, con el signo cambiado
        return -memoria[viejo]
    mide, nuevo = memoria[viejo], libre
    memoria[nuevo : nuevo + mide] = memoria[viejo : viejo + mide]
    nombres[nuevo] = nombres[viejo]
    memoria[viejo] = -nuevo
    libre += mide
    return nuevo


s = pide("s", None)
r = pide("r", s, None)
u = pide("u", r)
t = pide("t", None, s, None)
q = pide("q", t)
p = pide("p", r, q)
memoria[t + 1] = p
raices = [t, r]
print("antes:", {nombres[i]: i for i in (s, r, u, t, q, p)}, "| raíces:", raices)

mira = libre = 20
raices = [lleva(raiz) for raiz in raices]
while mira < libre:
    mide, nombre = memoria[mira], nombres[mira]
    memoria[mira + 1 : mira + mide] = [lleva(campo) for campo in memoria[mira + 1 : mira + mide]]
    print(f"{nombre} en {mira}: {memoria[mira + 1 : mira + mide]}, libre={libre}")
    mira += mide
print("raíces:", raices)
