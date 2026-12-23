# Las líneas que hay que traer para mover las chispas una vez, con la caché
# ocupada por otras cosas. En un fotograma caben 250 000 (ver el capítulo).
cuenta() {
    valgrind --tool=callgrind --cache-sim=yes --branch-sim=yes \
        --D1=32768,8,64 --LL=1048576,8,64 --toggle-collect='mide_*' \
        --callgrind-out-file=cuenta ./contar $1 $2 $3 >/dev/null 2>&1
    awk -v que="$1" -v modo="$4" '
        /^events/ { for (i = 2; i <= NF; i++) n[i] = $i }
        /^summary/ {
            for (i = 2; i <= NF; i++) v[n[i]] = $i
            lineas = v["DLmr"] + v["DLmw"]
            if (modo == "saltos")
                printf "%-14s%8d%14d\n", que, lineas, v["Bcm"]
            else
                printf "%-14s%8d%9.1f %%\n", que, lineas, lineas / 2500
        }' cuenta
}
if [ "$1" = todas ]; then
    echo "$2 chispas      líneas  de un fotograma"
    for como in objetos seguidas justas columnas; do cuenta $como $2 1; done
else
    echo "400000 sitios   líneas  saltos fallados"
    for cada in 8 2; do
        echo "activa una de cada $cada"
        for como in preguntando delante; do
            cuenta $como 400000 $cada saltos
        done
    done
fi
