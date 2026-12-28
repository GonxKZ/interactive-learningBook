# Los saltos que fallaría un predictor de los de hace años, contados por Cachegrind.
for v in p3 p4; do
  g++ -std=c++23 -O2 -fno-tree-vectorize -ffp-contract=off $v.cpp -o $v || exit 1
  valgrind --tool=cachegrind --cache-sim=no --branch-sim=yes --cachegrind-out-file=/dev/null ./$v 4096 20 2026 2>&1 >/dev/null |
    awk -v v=$v '/I *refs/ {i = $NF} /Branches/ {b = $3} /Mispredicts/ {m = $3}
                 END {printf "%s  instrucciones %s  saltos %s  fallados %s\n", v, i, b, m}'
done
