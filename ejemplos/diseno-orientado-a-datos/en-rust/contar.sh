# Lecturas e instrucciones por chispa, con y sin vectores.
echo "                    lecturas  instrucciones"
for con in "-C no-vectorize-loops" ""; do
    rustc --edition 2024 -C opt-level=3 $con fantasma.rs -o fantasma
    valgrind --tool=callgrind --cache-sim=yes --toggle-collect=mide_rust \
        --callgrind-out-file=cuenta ./fantasma >/dev/null 2>&1
    que="de una en una"
    [ -z "$con" ] && que="de varias en varias"
    awk -v que="$que" '
        /^events/ { for (i = 2; i <= NF; i++) n[i] = $i }
        /^summary/ { for (i = 2; i <= NF; i++) v[n[i]] = $i
            printf "%-20s%8.1f%15.1f\n", que, v["Dr"] / 1e5, v["Ir"] / 1e5 }' cuenta
done
