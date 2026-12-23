from tes import T, compila

viejo = T(de="BCPL", a="A", en="A")
nuevo = T(de="BCPL", a="B", en="BCPL")

cruzado = compila(nuevo, viejo, aqui="A")
print(cruzado)
print(compila(nuevo, cruzado, aqui="A"))
