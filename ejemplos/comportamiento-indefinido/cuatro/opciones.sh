# bash opciones.sh compilador
# Lo que contesta cada función, según las opciones con las que se compila.
fila() { printf '%-33s%-7s%-14s%-7s%s\n' "$@"; }

fila opciones crece da_la_vuelta apaga relee
for opciones in -O0 -O2 '-O2 -fwrapv' '-O2 -fno-strict-overflow' \
    '-O2 -fno-delete-null-pointer-checks' '-O2 -fno-strict-aliasing'; do
    "$1" -std=c23 -w -c prueba.c
    "$1" -std=c23 -w $opciones -c casos.c
    "$1" prueba.o casos.o -o prueba
    dice=()
    for caso in crece da_la_vuelta apaga relee; do
        dice+=("$(./prueba $caso 2>/dev/null || echo muere)")
    done
    fila "${opciones/-O2 /}" "${dice[@]}"
done 2>/dev/null
