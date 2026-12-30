# Los mismos cien mil puntos por tres programas y por tres funciones.
set -eu
for f in genera gira mide junto; do g++ -std=c++23 -Wall -Wextra -Wpedantic -Werror -O2 $f.cpp -o $f; done
echo "genera | gira | mide   $(./genera | ./gira | ./mide)"
echo "junto                  $(./junto)"
cuenta() { valgrind --tool=callgrind --callgrind-out-file=cuenta "$@" 2>/dev/null >/dev/null; sed -n 's/^summary: //p;s/^totals: //p' cuenta | head -1; }
./genera > uno.txt; ./gira < uno.txt > dos.txt
a=$(cuenta ./genera); b=$(cuenta ./gira < uno.txt); c=$(cuenta ./mide < dos.txt); d=$(cuenta ./junto)
echo; echo 'millones de instrucciones'
awk -v a=$a -v b=$b -v c=$c -v d=$d 'BEGIN { printf "  genera %4.0f\n  gira   %4.0f\n  mide   %4.0f\n  junto  %4.0f\n", a/1e6, b/1e6, c/1e6, d/1e6 }'
echo; echo "por las dos tuberías pasan $(cat uno.txt dos.txt | wc -c) bytes"
rm -f genera gira mide junto cuenta uno.txt dos.txt
