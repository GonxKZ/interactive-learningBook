import ast

arbol = ast.parse(open("mitad.py").read())
condicion = arbol.body[0].body[0].test
print(ast.dump(condicion, indent=2))
