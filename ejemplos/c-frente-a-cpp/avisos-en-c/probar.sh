dice() {
    if "$@" -Wall -Wextra -Wc++-compat -Werror -c f.c 2> /dev/null
    then echo calla
    else echo avisa
    fi
}
prueba() {
    printf '%s\n' "$1" > f.c
    en_gcc=$(dice gcc -std=c23)
    en_clang=$(dice clang -std=c23)
    printf '%s  %s   %s\n' "$en_gcc" "$en_clang" "$1"
}
echo 'GCC    Clang'
prueba 'int *notas(void *p) { return p; }'
prueba 'enum color { rojo, verde } c = 5;'
prueba 'struct caja { struct tapa { int n; } t; }; struct tapa suelta;'
prueba "int cuanto = sizeof('a');"
prueba 'const int LIMITE = 10;'
prueba 'int a[9]; int f(void) { struct a { int n; }; return sizeof(a); }'
