# Lo que cuesta un paso del fuego, contado en diez pasos.
echo "             líneas  instrucciones"
for como in objetos bytes; do
    valgrind --tool=callgrind --cache-sim=yes --D1=32768,8,64 \
        --LL=1048576,16,64 --toggle-collect='mide_*' \
        --callgrind-out-file=cuenta ./mapa $como 10 >/dev/null 2>&1
    awk -v que=$como '/^summary/ {
        printf "%-10s%9d%15d\n", que, ($9 + $10) / 10, $2 / 10 }' cuenta
done
