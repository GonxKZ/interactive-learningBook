#include "tandas.hpp"
#include <cstdio>

// region: trabajo
void trabajar(int vueltas) {
    for (int i = 0; i < vueltas; i++)
        asm volatile("imul %%rax, %%rax" ::: "rax");
}

// El primer hilo hace su parte solo, y luego se reparten la otra.
double tiempo(int hilos, int en_serie, int repartido) {
    std::atomic<long> lista = 0;
    return mediana(tandas(nucleos(hilos), [&](int yo, long tanda) {
        if (yo == 0) {
            trabajar(en_serie);
            lista = tanda;
        }
        while (lista < tanda) _mm_pause();
        trabajar(repartido / hilos);
    }));
}
// endregion

int main() {
    // region: preguntas
    const int serie = 16'000, resto = 144'000;  // el 10 % y el 90 %
    const double uno = tiempo(1, serie, resto);
    std::puts("hilos  mismo trabajo  Amdahl   mismo tiempo  Gustafson");
    for (int p : {1, 2, 4, 8}) {
        double igual = uno / tiempo(p, serie, resto);
        // Ahora cada hilo trae sus propias 144 000 vueltas.
        double hecho = 0.1 + 0.9 * p;
        double crece = hecho * uno / tiempo(p, serie, resto * p);
        std::printf("%5d %14.2f %7.2f %14.2f %10.2f\n", p, igual,
                    1 / (0.1 + 0.9 / p), crece, hecho);
    }
    // endregion
}
