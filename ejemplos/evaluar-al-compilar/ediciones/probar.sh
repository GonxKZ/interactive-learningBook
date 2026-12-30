echo '            11  14  17  20  23'
for f in bucle lambda memoria intento virtual estatica; do
    printf '%-10s' "$f"
    for e in 11 14 17 20 23; do
        "$COMPILADOR" -std=c++$e -pedantic-errors -c $f.cpp 2>/dev/null &&
            printf '  sí' || printf '  no'
    done
    echo
done
