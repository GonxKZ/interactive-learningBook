"""Todos los planes de dos generales que se mandan acuses por turnos."""

from itertools import product


# region: planes
def lo_que_ven(llegan):
    """Los mensajes van por turnos: el primero lo manda Ana, el segundo
    es el acuse de Bea… Devuelve cuántos ha recibido cada una."""
    return llegan // 2, (llegan + 1) // 2


def planes(mensajes):
    """Un plan dice, según cuántos has recibido, si atacas."""
    ana, bea = lo_que_ven(mensajes)
    for plan_ana in product((False, True), repeat=ana + 1):
        for plan_bea in product((False, True), repeat=bea + 1):
            yield plan_ana, plan_bea


def desenlaces(plan, mensajes):
    """Qué hacen las dos si solo llegan los primeros 0, 1, 2…"""
    for llegan in range(mensajes + 1):
        ve_ana, ve_bea = lo_que_ven(llegan)
        yield plan[0][ve_ana], plan[1][ve_bea]
# endregion


print("mensajes   planes   nadie va sola   y con todo entregado, atacan")
for mensajes in range(1, 13):
    todos = juntas = sirven = 0
    for plan in planes(mensajes):
        todos += 1
        final = [*desenlaces(plan, mensajes)]
        if all(ana == bea for ana, bea in final):
            juntas += 1
            # Si no llega nada, Bea no sabe que hay un ataque.
            sirven += final[-1] == (True, True) and not final[0][1]
    print(f"{mensajes:8} {todos:8} {juntas:15} {sirven:30}")
