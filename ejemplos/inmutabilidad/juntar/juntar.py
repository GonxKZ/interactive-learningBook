def cambios_de_sitio(guardando_el_de_antes):
    texto, antes, cambios = "", None, 0
    for _ in range(100_000):
        sitio = id(texto)
        if guardando_el_de_antes:
            antes = texto
        texto += "x"
        if id(texto) != sitio:
            cambios += 1
    return cambios


for guardando in (False, True):
    n = cambios_de_sitio(guardando)
    cuantos = "menos de cien" if n < 100 else n
    print("guardando el de antes," if guardando else "sin guardarlo,", cuantos)
