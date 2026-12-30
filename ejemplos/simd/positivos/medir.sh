g++ -std=c++23 -O2 -c principal.cpp
mide() {
  titulo=$1; shift
  g++ -std=c++23 "$@" positivos.cpp principal.o -o positivos && ./positivos "$titulo"
}
mide "con un salto" -O2 -fno-tree-vectorize -fno-if-conversion -fno-if-conversion2
mide "sin salto y de uno en uno" -O2 -fno-tree-vectorize
mide "de cuatro en cuatro" -O3
mide "de ocho en ocho" -O3 -march=x86-64-v3
mide "de dieciséis en dieciséis" -O3 -march=x86-64-v4
