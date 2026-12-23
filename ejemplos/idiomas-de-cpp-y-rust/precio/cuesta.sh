#!/bin/bash
# Sumar la altura de cien mil chispas. Se mide el programa con la suma y sin
# ella y se restan. Las líneas son las de 64 bytes que no estaban en una
# caché de 32 KB.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror suma.cpp chispa.cpp -o suma
corre() { # versión, todo o nada
    valgrind -q --tool=cachegrind --cache-sim=yes --I1=32768,8,64 \
        --D1=32768,8,64 --LL=8388608,16,64 \
        --cachegrind-out-file="$1.$2.cg" ./suma "$1" "$2" > "$1.$2.txt" 2> /dev/null
}
resta() { # versión, campo del resumen
    a=$(sed -n 's/^summary: //p' "$1.nada.cg" | cut -d' ' -f"$2")
    b=$(sed -n 's/^summary: //p' "$1.todo.cg" | cut -d' ' -f"$2")
    echo $((b - a))
}
echo '                       sizeof   bytes  peticiones  instrucciones  líneas'
fila() { # rótulo, versión
    corre "$2" nada & corre "$2" todo; wait
    read -r s b p _ < "$2.todo.txt"
    awk -v r="$1" -v s="$s" -v b="$b" -v p="$p" -v i="$(resta "$2" 1)" -v l="$(resta "$2" 5)" \
        'BEGIN { printf "%s", r; for (k = length(r); k < 23; ++k) printf " "
                 t = sprintf("%6d%8.1f%12d%15.1f%8.2f", s, b, p, i / 100000, l / 100000)
                 gsub(/\./, ",", t); print t }'
}
fila 'a la vista' vista
fila 'función en otro sitio' archivo
fila 'con un puntero' puntero
fila 'lo mismo, barajadas' barajado
