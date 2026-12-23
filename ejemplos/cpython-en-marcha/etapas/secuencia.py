import ast, dis
from _testinternalcapi import compiler_codegen

arbol = ast.parse(open("mitad.py").read())
modulo, _ = compiler_codegen(arbol, "mitad.py", 0, 0)
[mitad] = modulo.get_nested()
for codigo, dato, linea, *_ in mitad.get_instructions():
    print(f"{linea:3}  {dis.opname[codigo]:18}", dato)
