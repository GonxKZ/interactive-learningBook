# En qué se van las instrucciones de buscar en las ocho fotos.
set -eu
g++ -std=c++23 -O2 -fno-inline-functions-called-once -fno-inline-small-functions serie.cpp -o serie
valgrind --tool=callgrind --callgrind-out-file=cuenta ./serie > /dev/null 2>&1
callgrind_annotate --threshold=100 cuenta | awk '
    BEGIN { split("suavizar es_estrella buscar limpiar sumar", orden) }
    { gsub(",", "", $1) }
    $1 ~ /^[0-9]+$/ && match($0, /:(suavizar|es_estrella|buscar|limpiar|sumar)\(/) {
        cual = substr($0, RSTART + 1, RLENGTH - 2); son[cual] += $1; todas += $1
    }
    END { for (i = 1; i <= 5; ++i) printf "%-12s %4.0f %%\n", orden[i], 100 * son[orden[i]] / todas
          printf "\n%.0f millones de instrucciones\n", todas / 1e6 }'
rm -f serie cuenta
