#include "medir.hpp"
#include <cstdio>

extern "C" void vacia();
asm(".globl vacia\nvacia: ret");

// region: partes
[[gnu::noinline]] double guardar_leer_y_sumar(int n) {
    double total = 0, uno = 1, pila;
    for (int i = 0; i < n; ++i)
        asm volatile("movsd %0, %1; movsd %1, %0; addsd %2, %0"
                     : "+x"(total), "=m"(pila) : "x"(uno));
    return total;
}

[[gnu::noinline]] double solo_sumar(int n) {
    double total = 0, uno = 1;
    for (int i = 0; i < n; ++i)
        asm volatile("addsd %1, %0" : "+x"(total) : "x"(uno));
    return total;
}
// endregion

[[gnu::noinline]] double solo_llamar(int n) {
    double pila = 0;
#pragma GCC unroll 1
    for (int i = 0; i < n; ++i)
        asm volatile("call vacia" : "+m"(pila));
    return pila;
}

int main() {
    fijar();
    constexpr int n = 4096;
    std::printf("guardar, leer y sumar: %4.1f ciclos por vuelta\n", por_vuelta(n, [] { return guardar_leer_y_sumar(n); }));
    std::printf("solo sumar:            %4.1f ciclos por vuelta\n", por_vuelta(n, [] { return solo_sumar(n); }));
    std::printf("solo llamar:           %4.1f ciclos por vuelta\n", por_vuelta(n, [] { return solo_llamar(n); }));
}
