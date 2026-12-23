# Las instrucciones que ejecuta el programa entero, según valgrind.
cuenta() {
  valgrind --tool=callgrind --callgrind-out-file=/dev/null ./suma "$1" "$2" 2>&1 | sed -n 's/.*Collected : //p'
}
for modo in con sin; do
  corto=$(cuenta $modo 1000)
  largo=$(cuenta $modo 3000)
  # Se dan 100 pasadas. De 1000 a 3000 elementos hay 200 000 vueltas más, y lo demás se va en la resta.
  awk -v modo=$modo -v mas=$((largo - corto)) 'BEGIN { printf "%s chaleco: %.1f instrucciones por elemento\n", modo, mas / 200000 }'
done
