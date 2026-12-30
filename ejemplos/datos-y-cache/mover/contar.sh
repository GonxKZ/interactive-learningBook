# Lo que se trae y lo que se devuelve al mover cuatro millones, una vez.
for cual in juntas calientes columnas; do
    valgrind --tool=callgrind --cache-sim=yes --simulate-wb=yes \
        --D1=32768,8,64 --LL=1048576,8,64 --toggle-collect='*mueve*' \
        --callgrind-out-file=cuenta ./mover $cual 4194304 1 >/dev/null 2>&1
    awk -v cual=$cual '/^summary/ {
        printf "%-9s %4.0f MiB leídos %4.0f MiB devueltos\n",
            cual, $9 / 16384, $12 / 16384 }' cuenta
done
