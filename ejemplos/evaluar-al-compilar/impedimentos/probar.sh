for f in llama lee desborda fuera sin_valor caducado; do
    echo "$f"
    "$COMPILADOR" -std=c++23 -c "$f.cpp" 2>&1 |
        grep -oE "$BUSCA" | grep -vE 'in call to|declared here' |
        sed 's/^[a-z]*: //; s/^/    /'
done
