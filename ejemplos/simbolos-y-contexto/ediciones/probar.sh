#!/bin/sh
# Compila cada construcción con cada edición, de la más vieja a la más nueva,
# y escribe la primera que la acepta.
primera() {
    for edicion in 98 11 14 17 20 23 26; do
        if "$1" -std=c++$edicion -pedantic-errors -fsyntax-only -D"$2" construcciones.cpp 2>/dev/null; then
            echo "C++$edicion"
            return
        fi
    done
    echo "ninguna"
}
for caso in $(sed -n 's/^#ifdef //p' construcciones.cpp); do
    printf '%-18s %-6s %s\n' "$(echo "$caso" | tr 'A-Z_' 'a-z ')" "$(primera g++ "$caso")" "$(primera clang++ "$caso")"
done
