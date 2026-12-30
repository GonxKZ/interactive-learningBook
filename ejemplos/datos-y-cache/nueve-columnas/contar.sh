# Fallos en la L1 al sumar 4096 filas, campo a campo.
echo "columnas  separadas  accesos   fallos"
for caso in "8 4096" "9 4096" "12 4096" "9 4112" "12 4112"; do
    set -- $caso
    valgrind --tool=callgrind --cache-sim=yes --toggle-collect=suma \
        --D1=32768,8,64 --LL=1048576,8,64 --callgrind-out-file=cuenta \
        ./suma $1 $2 >/dev/null 2>&1
    awk -v n=$1 -v s=$2 '/^summary/ {
        printf "%8d %10d %8d %8d\n", n, s, 4096 * n, $6 }' cuenta
done
