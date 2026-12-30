#!/bin/bash
set -euo pipefail
C='g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror -Wno-unused-result'
$C pregunta.cpp -o pregunta
for m in hilos reactor proactor corutinas mitades lider todos; do
    $C $m.cpp memoria.cpp -o $m
    ./$m > /dev/null 2>&1 &
    printf '%-10s ' $m
    ./pregunta
    wait
done
