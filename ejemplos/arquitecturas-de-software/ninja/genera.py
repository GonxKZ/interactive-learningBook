"""Decide todo lo que hay que decidir, una vez, y lo deja escrito."""
from pathlib import Path

# region: genera
rapido = True
opciones = "-O2" if rapido else "-O0 -g"
objetos = []
print(f"rule compila\n  command = g++ {opciones} -c $in -o $out")
print("rule enlaza\n  command = g++ $in -o $out")
for cpp in sorted(Path("src").glob("*.cpp")):
    objetos.append(f"{cpp.stem}.o")
    print(f"build {objetos[-1]}: compila {cpp}")
print("build particulas: enlaza", *objetos)
# endregion
