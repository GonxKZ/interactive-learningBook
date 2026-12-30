# sh compara.sh uno otro
if cmp -s "$1" "$2"; then echo "iguales"; else echo "distintos"; fi
