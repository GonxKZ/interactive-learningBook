#!/bin/bash
# Compila las cuatro versiones, comprueba que cada pareja escribe lo mismo
# y cuenta lo que cambia al pasar de ordenar por título a ordenar por páginas.
set -euo pipefail
for v in antes paginas; do
    for f in con-patron sin-patron; do
        g++ -std=c++23 -Wall -Wextra -Werror "$v/$f.cpp" -o "$v/$f" &
    done
done
wait
for v in antes paginas; do cmp <("$v/con-patron") <("$v/sin-patron"); done
echo '            líneas   líneas nuevas al cambiar'
for f in con-patron sin-patron; do
    printf '%-10s%8d%12d\n' "$f" "$(grep -c . "antes/$f.cpp")" \
        "$(diff "antes/$f.cpp" "paginas/$f.cpp" | grep -c '^> *[^ ]')"
done
