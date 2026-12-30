"""Escribe la misma partícula con sus cuatro campos en los 24 órdenes posibles, en C y en Java."""
from itertools import permutations

EN_C = ["bool viva;", "double x;", "int id;", "char *nombre;"]
EN_JAVA = ["boolean viva;", "double x;", "int id;", "String nombre;"]

with open("ordenes.c", "w") as c:
    c.write("#include <stdio.h>\n\nint main(void) {\n")
    for orden in permutations(EN_C):
        c.write(f'    printf("%zu\\n", sizeof(struct {{ {" ".join(orden)} }}));\n')
    c.write("}\n")

with open("Ordenes.java", "w") as java:
    java.write("public class Ordenes {\n")
    for i, orden in enumerate(permutations(EN_JAVA)):
        java.write(f"    static class P{i} {{ {' '.join(orden)} }}\n")
    java.write("\n    public static void main(String[] args) {\n")
    for i in range(24):
        java.write(f"        System.out.println(Medida.bytes(() -> new P{i}()));\n")
    java.write("    }\n}\n")
