# Escribe cada línea, comprueba que GCC la compila como C y enseña de qué se queja G++.
prueba() {
    printf '%s\n' "$1" | tee linea.c
    gcc -std=c23 -pedantic-errors -c linea.c 2> /dev/null || echo '    en C tampoco compila'
    g++ -std=c++23 -pedantic-errors -c -x c++ linea.c 2>&1 | grep -m1 -o 'error: .*' | sed 's/^/    /'
}
prueba 'char lado[4] = "este";'
prueba 'int notas[] = {7.5, 9};'
prueba 'enum modo { leer = 1, escribir = 2 } m = leer | escribir;'
prueba 'struct mesa { int n; }; typedef int mesa;'
prueba 'void apagar(bool luz) { luz--; }'
prueba 'void contar(void) { register int n = 0; n++; }'
prueba 'int f(int n) { switch (n) { case 1: int a = 3; return a; default: return 0; } }'
