#include "tandas.hpp"
#include <cstdio>

// region: sumar
struct alignas(64) Total {
    std::atomic<double> suma = 0;
};
Total de_todos[8];
Total suyos[8][8];  // ocho para cada hilo

void sumar(Total (&totales)[8], double dato) {
    for (Total& total : totales)
        total.suma.fetch_add(dato, std::memory_order_relaxed);
}
// endregion

// region: pedidos
void pedidos(int yo, bool juntos) {
    for (int i = 0; i < 60; i++) {
        for (int j = 0; j < 300; j++)  // lo que calcula por su lado
            asm volatile("imul %%rax, %%rax" ::: "rax");
        sumar(juntos ? de_todos : suyos[yo], yo);
    }
}
// endregion

int main(int, char* argumentos[]) {
    const bool juntos = argumentos[1] == nullptr;
    double una = 0;
    for (int hilos = 1; hilos <= 8; hilos++) {
        auto hacer = [=](int yo, long) { pedidos(yo, juntos); };
        double ritmo = hilos / mediana(tandas(nucleos(hilos), hacer));
        if (hilos == 1) una = ritmo;
        std::printf("%d %.2f\n", hilos, ritmo / una);
    }
}
