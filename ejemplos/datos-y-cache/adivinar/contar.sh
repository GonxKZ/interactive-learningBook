# Las que faltan al recorrer 65 536 líneas, sin adivino y con él. El
# salto 2 da una vuelta a las pares y otra a las impares.
echo "salto   sin él   con él"
for salto in 1 -1 2 0; do
    for adivino in no yes; do
        valgrind --tool=callgrind --cache-sim=yes \
            --simulate-hwpref=$adivino --toggle-collect=sigue \
            --D1=32768,8,64 --LL=1048576,8,64 \
            --callgrind-out-file=cuenta-$adivino \
            ./ordenes $salto >/dev/null 2>&1
    done
    awk -v salto=$salto '/^summary/ { n = n sprintf(" %8d", $9) }
        END { printf "%5s%s\n", salto ? salto : "azar", n }' \
        cuenta-no cuenta-yes
done
