prueba() {
    m=$("$COMPILADOR" -std=c++23 "-D$2=$3" -c "$1" 2>&1 |
        grep -oE "$BUSCA" | head -1)
    echo "$3: ${m:-compila}"
}
echo 'vueltas de un bucle'
for n in 262144 262145 1000000 2000000; do
    prueba vueltas.cpp VUELTAS $n
done
echo 'llamadas una dentro de otra'
for n in 511 512; do prueba hondo.cpp HASTA $n; done
