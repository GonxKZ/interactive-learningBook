def avisa(texto):
    yield texto

def recorrido():
    yield from avisa("uno")
    yield from avisa("dos")
    yield "tres"

print(list(recorrido()))
