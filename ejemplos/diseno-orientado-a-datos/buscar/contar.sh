# Por búsqueda: líneas traídas, instrucciones y saltos fallados.
echo "              líneas  instrucciones  saltos fallados"
for como in enteras tiempos siguiendo; do
    valgrind --tool=callgrind --cache-sim=yes --branch-sim=yes \
        --D1=32768,8,64 --LL=1048576,16,64 --toggle-collect='mide_*' \
        --callgrind-out-file=cuenta ./claves $como >/dev/null 2>&1
    awk -v que=$como '
        /^events/ { for (i = 2; i <= NF; i++) n[i] = $i }
        /^summary/ { for (i = 2; i <= NF; i++) v[n[i]] = $i / 10000
            printf "%-10s%10.1f%15.1f%17.1f\n", que, v["DLmr"] + v["DLmw"],
                v["Ir"], v["Bcm"] }' cuenta
done
