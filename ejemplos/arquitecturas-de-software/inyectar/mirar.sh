# Qué se ve de cada mundo desde el depurador, parado al final de main.
set -eu
for p in localizador inyectado; do
    g++ -std=c++23 -Wall -Wextra -Wpedantic -Werror -O0 -g $p.cpp -o $p
    echo "$p"
    ./$p | sed 's/^/  /'
    gdb -q -nx -batch -ex 'set confirm off' -ex 'set debuginfod enabled off' -ex 'set print address off' \
        -ex 'break printf' -ex run -ex 'up' -ex 'set print object on' \
        -ex 'ptype /o mundo' -ex 'print mundo' -ex 'print mundo.reloj' ./$p 2>/dev/null | sed -n 's/^\$1 = /  mundo = /p;s/^\$2 = /  mundo.reloj = /p'
    rm -f $p
done
