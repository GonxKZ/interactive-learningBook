"""El líder se queda al otro lado de un corte y no lo sabe. Mientras, los
demás eligen a otro y cambian el saldo. ¿Qué contesta el viejo?"""

from servidor import Entrada, Servidor

grupo = [Servidor(f"S{n}", [Entrada(1, "saldo 100")], 1)
         for n in range(1, 6)]
viejo, cerca, *lejos = grupo
viejo.papel = "líder"
for uno in grupo:
    uno.confirmado = 1

# En el 0 se corta la red. Era justo cuando le habían contestado todos.
PLAZO = 150             # antes de eso no se presenta nadie
CORTE, ELIGEN, ESCRIBEN = 0, 180, 200


def lo_que_pasa_lejos(ahora):
    nuevo = lejos[0]
    if ahora >= ELIGEN and nuevo.papel != "líder":
        nuevo.se_entera(2)
        nuevo.voto, nuevo.papel = nuevo.nombre, "líder"
        for otro in lejos[1:]:
            assert otro.pide_el_voto(2, nuevo.nombre, nuevo.ultima())[1]
    if ahora >= ESCRIBEN and len(nuevo.registro) == 1:
        nuevo.registro.append(Entrada(2, "saldo 30"))
        for otro in lejos[1:]:
            assert otro.anade(2, (1, 1), nuevo.registro[1:], 1)[1]
        nuevo.confirmado = 2


# region: maneras
def de_memoria(reloj):
    return True


def pregunta(reloj):
    """Manda un latido y espera a que le contesten más de la mitad."""
    contestan = sum(otro.anade(viejo.mandato, viejo.ultima(), [], 1)[1]
                    for otro in [cerca])        # a los demás no les llega
    return contestan + 1 >= 3


def arrendamiento(reloj):
    """Los demás prometieron no elegir a otro en 150 ms. Deja un margen."""
    return reloj - CORTE < PLAZO * 0.9
# endregion


print("el líder viejo contesta      a los 100 ms    a los 250 ms")
filas = [(titulo, manera, prisa) for titulo, manera, prisa in (
    ("de memoria", de_memoria, 1),
    ("si le siguen", pregunta, 1),
    ("con un arrendamiento", arrendamiento, 1),
    ("y con el reloj a la mitad", arrendamiento, 0.5))]
celdas = {}
for ahora in 100, 250:
    lo_que_pasa_lejos(ahora)
    for titulo, manera, prisa in filas:
        saldo = viejo.registro[viejo.confirmado - 1].orden
        celdas[titulo, ahora] = saldo if manera(ahora * prisa) else "nada"
for titulo, *_ in filas:
    print(f"{titulo:27}{celdas[titulo, 100]:>14}{celdas[titulo, 250]:>16}")
print(f"{'y es verdad que hay':27}{'saldo 100':>14}"
      f"{lejos[0].registro[-1].orden:>16}")
