#!/bin/sh
# prueba <qué es> <código>: qué ediciones lo admiten
prueba() {
    fila=$(printf '%-26s' "$1")
    for e in 11 14 17 20 23; do
        if echo "$2" | $C -std=c++$e -pedantic-errors -fsyntax-only \
            -x c++ - 2>/dev/null; then r=vale; else r=--; fi
        fila="$fila $(printf '%-5s' $r)"
    done
    echo "$fila" | sed 's/ *$//'
}
C=$1
echo "                           11    14    17    20    23"
prueba 'corriente' 'struct A { int x, y; }; A a{1, 2};'
prueba 'con valor por defecto' \
    'struct A { int x, y = 5; }; A a{1, 2};'
prueba 'con una clase base' \
    'struct B { int x; }; struct A : B { int y; }; A a{{1}, 2};'
prueba 'A() = default;' \
    'struct A { A() = default; int x, y; }; A a{1, 2};'
prueba 'entre ( )' 'struct A { int x, y; }; A a(1, 2);'
prueba 'con nombres' 'struct A { int x, y; }; A a{.x = 1, .y = 2};'
