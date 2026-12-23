#!/bin/bash
# Cuenta las instrucciones de cada división con cuatrocientos títulos.
set -euo pipefail
python3 generar.py > muchos.txt
g++ -std=c++23 -O2 pasos/*.cpp -o p &
g++ -std=c++23 -O2 decisiones/*.cpp -o d &
g++ -std=c++23 -O2 -flto decisiones/*.cpp -o e &
wait

medir() {
    valgrind -q --tool=callgrind --callgrind-out-file="$2.cg" "./$2" \
        < muchos.txt > "$2.txt"
    cmp "$2.txt" p.txt
    printf '%-29s%s\n' "$1" "$(python3 llamadas.py "$2.cg")"
}
echo '                            instrucciones    llamadas'
medir 'por pasos' p
medir 'por decisiones' d
medir 'por decisiones, con -flto' e
