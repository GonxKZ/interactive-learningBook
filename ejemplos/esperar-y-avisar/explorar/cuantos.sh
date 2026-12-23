# La versión de una sola condición, con más hilos y más sitios.
echo "meten  sacan  sitios  todos parados"
for caso in "1 1 1" "1 2 1" "2 2 2" "1 3 2" "2 3 2" "1 4 2" "3 3 3"; do
    set -- $caso
    sed -e "s/^1 hilo mete/$1 hilos mete/" \
        -e "s/^2 hilos saca/$2 hilos saca/" \
        -e "s/hay == 1: espera/hay == $3: espera/" \
        -e "s/exige hay == 1/exige hay > 0/" una.txt > caso.txt
    pasa=$(python3 explorar.py caso.txt | sed -n 's/.*para siempre *//p')
    printf '%5d %6d %7d  %s\n' "$1" "$2" "$3" "$pasa"
done
