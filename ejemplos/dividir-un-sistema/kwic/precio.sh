#!/bin/bash
# Cuenta las instrucciones de cada división con cuatrocientos títulos.
# A cada cuenta se le quita lo que gasta el mismo programa sin ningún título.
set -euo pipefail
python3 generar.py > muchos.txt
cp -r decisiones casillas
cp cambios/casillas/decisiones/* casillas/
g++ -std=c++23 -O2 pasos/*.cpp -o p &
g++ -std=c++23 -O2 decisiones/*.cpp -o d &
g++ -std=c++23 -O2 casillas/*.cpp -o c &
g++ -std=c++23 -O2 -flto decisiones/*.cpp -o df &
g++ -std=c++23 -O2 -flto casillas/*.cpp -o cf &
wait

contar() {  # programa, títulos
    valgrind -q --tool=callgrind --callgrind-out-file="$1.$2.cg" "./$1" \
        < "$2" > "$1.$2.salida"
}
for programa in p d c df cf; do
    : > nada.txt
    contar "$programa" muchos.txt &
    contar "$programa" nada.txt &
    wait
    cmp "$programa.muchos.txt.salida" p.muchos.txt.salida
done

fila() {
    printf '%-27s%s\n' "$1" \
        "$(python3 llamadas.py "$2.muchos.txt.cg" "$2.nada.txt.cg")"
}
echo '                           instrucciones    llamadas'
fila 'por pasos' p
fila 'por decisiones' d
fila '  y con -flto' df
fila 'con una casilla de más' c
fila '  y con -flto' cf
