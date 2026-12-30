# P1 con cajas de 256 partículas: una sola, o varias que dan un paso cada una, por turnos.
[ -x m-p1 ] || g++ -std=c++23 -O2 -ffp-contract=off -DVERSION='"p1.cpp"' medir.cpp -o m-p1 || exit 1
rm -f sale-*
for vuelta in 1 2 3; do
  for cajas in 1 4 16 64; do CAJAS=$cajas ./m-p1 8 >> "sale-$cajas" || exit 1; done
done
printf 'cajas         '; printf '%8d' 1 4 16 64; echo
printf '%-14s' p1
for cajas in 1 4 16 64; do sort -n "sale-$cajas" | head -1 | tr -d '\n'; done; echo
