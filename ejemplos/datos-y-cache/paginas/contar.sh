# Una TLB es una caché cuyas líneas son páginas. Aquí, 72 entradas y
# 3072 detrás. Con 2 MiB, detrás hay 384, que es lo que admite valgrind.
echo "datos      páginas    faltan en la primera  en la segunda"
for caso in "seguidas normales 4096 3072" "columnas normales 4096 3072" \
            "seguidas enormes 2097152 384" "columnas enormes 2097152 384"; do
    set -- $caso
    valgrind --tool=callgrind --cache-sim=yes --toggle-collect='coge*' \
        --D1=$((72 * $3)),72,$3 --LL=$(($4 * $3)),24,$3 \
        --I1=294912,72,4096 \
        --callgrind-out-file=cuenta ./saltos $1 $2 >/dev/null 2>&1
    awk -v datos=$1 -v paginas=$2 '/^summary/ {
        printf "%-10s %-10s %20d %14d\n", datos, paginas, $6, $9 }' cuenta
done
