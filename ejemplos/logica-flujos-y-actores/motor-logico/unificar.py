from motor import escribe, leer, unifica

parejas = [
    ("junta([a, b], [c], Z)", "junta([X|R], Y, [X|S])"),
    ("par(X, X)", "par(a, b)"),
    ("par(X, b)", "par(a, Y)"),
    ("X", "[a|X]"),
]
for una, otra in parejas:
    [[a], [b]] = leer(f"{una}. {otra}.")
    s = unifica(a, b, {})
    print(f"{una}  con  {otra}")
    if s is None:
        print("  no se puede")
    else:
        print("  " + ", ".join(f"{nombre} = {escribe(t, {})}" for nombre, t in s.items()))
