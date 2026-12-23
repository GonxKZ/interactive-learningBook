# Lo que cuesta un fotograma, contado en una caché de 1 MiB vacía.
cuenta() {
    valgrind --tool=callgrind --cache-sim=yes --branch-sim=yes \
        --D1=32768,8,64 --LL=1048576,16,64 --toggle-collect='mide_*' \
        --callgrind-out-file=cuenta ./estados $1 $2 >/dev/null 2>&1
    awk -v que="$1" -v entre="${3:-1}" -v solo="$4" '
        /^events/ { for (i = 2; i <= NF; i++) n[i] = $i }
        /^summary/ {
            for (i = 2; i <= NF; i++) v[n[i]] = $i / entre
            lineas = v["DLmr"] + v["DLmw"]
            if (solo) printf "%d", lineas
            else printf "%-12s%8d%15d%17d\n", que, lineas, v["Ir"],
                v["Bcm"] + v["Bim"]
        }' cuenta
}
case $1 in
cambian)
    echo "cambian   enum en la nave   tablas   enum aparte"
    for parte in 0 1 5 10 20 40; do
        n=$((parte * 1000))
        printf "%5d %%%18s%9s%14s\n" $parte "$(cuenta dentro $n 4 si)" \
            "$(cuenta tablas $n 4 si)" "$(cuenta aparte $n 4 si)"
    done ;;
*)
    echo "              líneas  instrucciones  saltos fallados"
    for como in "$@"; do cuenta $como; done ;;
esac
