#include <algorithm>
#include <ctime>
#include <print>
#include <thread>
#include <vector>

#include "cola-con-cerrojo.h"
#include "equipo.h"

double cpu() {
    timespec t;
    clock_gettime(CLOCK_PROCESS_CPUTIME_ID, &t);
    return static_cast<double>(t.tv_sec) * 1e9
         + static_cast<double>(t.tv_nsec);
}

// region: medir
template <class F>
double tarda(int cuantas, F f) {
    const double antes = cpu();
    for (int k = 0; k < cuantas; ++k) f();
    return (cpu() - antes) / cuantas;
}

// Lo que cuesta f en sumas seguidas: la mediana de muchas parejas.
template <class F>
double en_sumas(int cuantas, F f) {
    std::vector<double> veces;
    long x = 1;
    for (int ronda = 0; ronda < 301; ++ronda) {
        const double suma = tarda(100'000, [&] {
            asm volatile("add $1, %0" : "+r"(x));
        });
        veces.push_back(tarda(cuantas, f) / suma);
    }
    std::ranges::nth_element(veces, veces.begin() + 150);
    return veces[150];
}
// endregion

int main() {
    long hechas = 0;
    auto nada = [&] { ++hechas; };
    Equipo<> e(1);
    Equipo<ColaConCerrojo> con_cerrojo(1);
    std::println("{:<26}{:>7}", "", "sumas");
    std::println("{:<26}{:>7.0f}", "una tarea",
                 en_sumas(5'000, [&] { e.las_dos(nada, nada); }));
    std::println("{:<26}{:>7.0f}", "con un cerrojo en la cola",
                 en_sumas(5'000, [&] { con_cerrojo.las_dos(nada, nada); }));
    std::println("{:<26}{:>7.0f}", "un hilo",
                 en_sumas(20, [&] { std::jthread h(nada); }));
}
