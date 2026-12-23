import ast, dis, io, tokenize
from _testinternalcapi import compiler_codegen, optimize_cfg

fuente = open("mitad.py").read()

# region: piezas
print("PIEZAS")
lector = io.StringIO(fuente).readline
print([p.string for p in tokenize.generate_tokens(lector)][:14])
# endregion

# region: arbol
print("ÁRBOL")
arbol = ast.parse(fuente)
print(ast.dump(arbol.body[0].body[0].test, indent=2))
# endregion

def escribir(secuencia):
    for codigo, dato, linea, *_ in secuencia.get_instructions():
        print(f"{linea:3} {dis.opname[codigo]:20} {dato or ''}")

# region: secuencia
print("SECUENCIA")
modulo, _ = compiler_codegen(arbol, "mitad.py", 0, 0)
secuencia = modulo.get_nested()[0]
escribir(secuencia)
# endregion

# region: bytecode
print("BYTECODE")
programa = {}
exec(compile(fuente, "mitad.py", "exec"), programa)
dis.dis(programa["mitad"])
# endregion
