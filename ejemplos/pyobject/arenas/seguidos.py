objetos = [object() for i in range(10_000)]
saltos = [id(b) - id(a) for a, b in zip(objetos, objetos[1:])]
print("a 16 bytes del anterior, más del 95 %:",
      saltos.count(16) / len(saltos) > 0.95)

p = object()
direccion = id(p)
del p
q = object()
print("en el sitio del que se fue:", id(q) == direccion)
