import ast

for cuenta in ["-2 ** 2", "2 ** 3 ** 2", "3 > 2 > 1"]:
    print(cuenta, "vale", eval(cuenta))
    print(ast.dump(ast.parse(cuenta, mode="eval").body, indent=2), "\n")
