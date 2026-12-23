"""Reglas que cada copia cumple, y que juntas no se cumplen."""

from random import Random


# region: banco
def sin_preguntar(saldo, sacan, azar):
    """Cada copia mira lo que hay según ella. Se ponen al día al final
    de cada tanda de diez."""
    sabe, gastado = [saldo] * 3, 0
    for n, cuanto in enumerate(sacan, 1):
        copia = azar.randrange(3)
        if sabe[copia] >= cuanto:
            sabe[copia] -= cuanto
            gastado += cuanto
        if n % 10 == 0:
            sabe = [saldo - gastado] * 3
    return saldo - gastado, 0


def con_reserva(saldo, sacan, azar):
    """El saldo se reparte, y cada copia gasta de su parte sin decir
    nada. Si no le llega, pregunta a las otras y se reparte otra vez."""
    parte, preguntas = [saldo // 3] * 3, 0
    parte[0] += saldo % 3
    for cuanto in sacan:
        copia = azar.randrange(3)
        if parte[copia] < cuanto:
            preguntas += 1
            total = sum(parte)
            suya = min(total, max(cuanto, total // 3))
            parte = [(total - suya) // 2] * 3
            parte[copia] = total - 2 * parte[0]
        if parte[copia] >= cuanto:
            parte[copia] -= cuanto
    return sum(parte), preguntas
# endregion


def banco():
    print("mil euros en tres copias, y compras de 1 a 20")
    print("compras   sin preguntar, queda   con reserva, queda",
          "  preguntas")
    for compras in 60, 90, 120, 200:
        azar = Random(12)
        sacan = [azar.randint(1, 20) for _ in range(compras)]
        sin, _ = sin_preguntar(1000, sacan, azar)
        con, preguntas = con_reserva(1000, sacan, azar)
        print(f"{compras:7}{sin:23}{con:21}{preguntas:12}")


# region: carpetas
def da_vueltas(dentro_de, carpeta):
    """Si subiendo de carpeta en carpeta se vuelve a la misma."""
    pasadas = set()
    while carpeta in dentro_de:
        if carpeta in pasadas:
            return True
        pasadas.add(carpeta)
        carpeta = dentro_de[carpeta]
    return False


def mueve(dentro_de, carpeta, a_donde):
    """Cada copia comprueba lo suyo antes de mover."""
    nuevo = dentro_de | {carpeta: a_donde}
    return dentro_de if da_vueltas(nuevo, carpeta) else nuevo
# endregion


def carpetas():
    todas = {"viajes": "notas", "fotos": "notas"}
    movil = mueve(todas, "viajes", "fotos")
    portatil = mueve(todas, "fotos", "viajes")
    juntas = todas | {c: d for copia in (movil, portatil)
                      for c, d in copia.items() if todas[c] != d}
    print("en el móvil:   ", movil)
    print("en el portátil:", portatil)
    print("juntas:        ", juntas)
    for nombre, copia in (("el móvil", movil), ("el portátil", portatil),
                          ("las dos juntas", juntas)):
        print(f"¿da vueltas {nombre}?",
              "sí" if da_vueltas(copia, "fotos") else "no")


if __name__ == "__main__":
    banco()
    carpetas()
