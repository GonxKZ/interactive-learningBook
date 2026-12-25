# Las cuatro sumas, en tres niveles. Donde no compila, se salta.
g++ -std=c++23 -O2 -c principal.cpp
for nivel in v2 v3 v4; do
  for manera in intrinsecas highway agner std-simd; do
    g++ -std=c++23 -O2 -march=x86-64-$nivel -maes -mpclmul -c $manera.cpp -o suma.o $(vectores) 2> /dev/null || continue
    g++ principal.o suma.o -o suma && ./suma $nivel $manera
  done
done
