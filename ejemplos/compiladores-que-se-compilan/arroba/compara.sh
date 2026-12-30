# sh compara.sh uno otro
if cmp -s "$1" "$2"; then echo "$1 y $2 son iguales, byte a byte"; else echo "$1 y $2 son distintos"; fi
