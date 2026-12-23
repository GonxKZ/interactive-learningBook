pasa() {
    if "$@" -pedantic-errors -c f.c 2> /dev/null
    then echo sí
    else echo no
    fi
}
prueba() {
    printf '%s\n' "$2" > f.c
    como_c=$(pasa gcc -std=c23)
    como_cpp=$(pasa g++ -std=c++23 -x c++)
    printf '%s  %s   %s   %s\n' "$1" "$como_c" "$como_cpp" "$2"
}
echo '   C    C++'
prueba 1 'char *saludo = "hola";'
prueba 2 'int sumar(int); double sumar(double);'
prueba 3 'int vidas; int vidas;'
prueba 4 'struct punto { int x, y; }; struct punto p = {};'
prueba 5 'const int limite;'
prueba 6 'int new = 3;'
prueba 7 'void nada(int) {}'
prueba 8 'enum dia { lunes }; int n = lunes;'
