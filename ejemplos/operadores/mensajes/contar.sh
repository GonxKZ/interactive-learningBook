# Cuántas líneas escribe cada compilador por un solo `<<` que no existe.
for compilador in g++ clang++; do
    for como in "" -DAMIGOS; do
        printf '%-8s %-15s %4d líneas\n' "$compilador" "$([ "$como" ] && echo 'amigos ocultos' || echo libres)" \
            "$($compilador -std=c++23 $como -fsyntax-only veinte.cpp 2>&1 | wc -l)"
    done
done
