# Compila la función de cuatro maneras y dice los ciclos de cada llamada, según los números que haya.
g++ -std=c++23 -O2 -c principal.cpp
mide() {
  titulo=$1; shift
  g++ -std=c++23 -O3 "$@" escala.cpp principal.o -o cola && ./cola "$titulo"
}
echo "números                 1     4     8    15    16    17    31    32   100"
mide "de uno en uno      " -fno-tree-vectorize
mide "con cola           " -march=x86-64-v4
mide "máscara en la cola " -march=x86-64-v4 --param vect-partial-vector-usage=1
mide "máscara en todo    " -march=x86-64-v4 --param vect-partial-vector-usage=2
