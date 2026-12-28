"""Mil pruebas al azar en las dos versiones de x86, la de los búferes y
la de las flechas."""
import random

from flechas import en_una_fila, finales, x86
from prueba import un_paso
from tso import explora

random.seed(6)
iguales = raras = 0
for _ in range(1000):
    numero = iter(range(1, 99))
    hilos = [[un_paso(h, i, random.choice(["{} = {}", "r{1} = {0}"] * 3
                                          + ["xchg {} = {}", "valla"])
                      .format(random.choice("xy"), next(numero)))
              for i in range(random.randint(1, 4 if h < 2 else 1))]
             for h in range(random.choice([2, 2, 3]))]
    con_bufer, _ = explora(hilos)
    iguales += con_bufer == finales(hilos, x86)
    raras += con_bufer != finales(hilos, en_una_fila)
print("pruebas con los mismos finales en las dos:", iguales, "de 1000")
print("con alguno que no cabe en una fila:", raras)
