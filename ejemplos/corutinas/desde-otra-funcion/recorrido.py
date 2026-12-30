def avisa(texto):
    yield texto

def recorrido():
    avisa("uno")
    avisa("dos")
    yield "tres"

print(list(recorrido()))
