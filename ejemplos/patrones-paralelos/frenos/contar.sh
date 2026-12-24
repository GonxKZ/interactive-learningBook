# Lo que hace cada cálculo en mil pasos, contado con una caché simulada de 256 KB.
set -eu
g++ -std=c++23 -Wall -Wextra -Wpedantic -Werror -O2 frenos.cpp -o frenos
echo 'cada mil pasos          instrucciones     líneas que hay que traer'
n=0
for cual in parejas plantilla enlaces automata; do
    valgrind --tool=callgrind --callgrind-out-file=cuenta --cache-sim=yes --D1=32768,8,64 --LL=262144,8,64 \
        --toggle-collect="$cual*" ./frenos $n 2>/dev/null
    # Ir Dr Dw I1mr D1mr D1mw ILmr DLmr DLmw
    awk -v cual=$cual -v miles=$([ $n = 0 ] && echo 20000 || echo 4000) '/^(summary|totals):/ { printf "%-22s%15.0f%29.1f\n", cual, $2 / miles, ($9 + $10) / miles; exit }' cuenta
    n=$((n + 1))
done
rm -f cuenta frenos
