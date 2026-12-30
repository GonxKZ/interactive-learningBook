programas = [
    "if x = 3: pass",
    "f(1 2)",
    'print "hola"',
    "lista = [1, 2\nx = 3",
    "a b",
]
for programa in programas:
    try:
        compile(programa, "p.py", "exec")
    except SyntaxError as error:
        print(repr(programa))
        print(f"    {error.lineno}:{error.offset}  {error.msg}")
