# Instrucciones en una ronda, con mil números menores que 2^exponente.
echo "exponente  disperso      bits     tabla"
for exponente in 12 16 20 24; do
    for cual in disperso bits tabla; do
        valgrind --tool=callgrind --toggle-collect='*rondas*' \
            --callgrind-out-file=cuenta-$cual ./rondas $cual $exponente \
            >/dev/null 2>&1
    done
    awk -v e=$exponente '/^summary/ { n = n sprintf(" %9d", $2 / 200) }
        END { printf "%9d%s\n", e, n }' \
        cuenta-disperso cuenta-bits cuenta-tabla
done
