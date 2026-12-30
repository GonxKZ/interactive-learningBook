# region: jugadores
def ana():
    for golpe in ("saca", "resta", "falla"):
        print("ana", golpe)
        yield "luis"

def luis():
    while True:
        print("luis devuelve")
        yield "ana"
# endregion

# region: reparto
def reparte(corutinas, quien):
    while True:
        try:
            quien = next(corutinas[quien])
        except StopIteration:
            return quien

ultima = reparte({"ana": ana(), "luis": luis()}, "ana")
print("acaba", ultima)
# endregion
