# Las líneas que se traen en diez fotogramas para tocar un componente de cada
# una de las 20 000 entidades, con una caché de 1 MiB y con otra de 32 MiB.
cuenta() {
    valgrind --tool=callgrind --cache-sim=yes --D1=32768,8,64 \
        --LL=$3,16,64 --toggle-collect='*mide_*' \
        --callgrind-out-file=cuenta ./entidades $1 $2 20000 10 \
        >/dev/null 2>&1
    awk '/^summary/ { print $9 + $10 }' cuenta
}
for cache in 1048576 33554432; do
    echo "caché de $((cache / 1048576)) MiB    saltando  seguidos    veces"
    for bytes in 4 16 64; do
        echo "$bytes $(cuenta saltando $bytes $cache)" \
            "$(cuenta seguidos $bytes $cache)" | awk '{
            printf "%2d bytes      %10d%10d", $1, $2, $3
            if ($3) printf "%9.1f\n", $2 / $3; else print "         " }'
    done
done
