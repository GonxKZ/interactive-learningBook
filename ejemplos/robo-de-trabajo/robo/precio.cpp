#include <algorithm>
#include <ctime>
#include <print>
#include <thread>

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

// Lo que cuesta f en sumas seguidas. De cada cosa se queda con la vez que
// menos ha tardado, que es cuando menos la estorban los demás programas.
template <class F>
double en_sumas(int rondas, int cuantas, F f) {
    double suma = 1e18, tarea = 1e18;
    long x = 1;
    for (int ronda = 0; ronda < rondas; ++ronda) {
        // De veinte en veinte, para que no se note el salto del bucle.
        const double veinte = tarda(1'000, [&] {
            asm volatile(".rept 20\n\tadd $1, %0\n\t.endr" : "+r"(x));
        });
        suma = std::min(suma, veinte / 20);
        tarea = std::min(tarea, tarda(cuantas, f));
    }
    return tarea / suma;
}
// endregion

int main() {
    long hechas = 0;
    auto nada = [&] { ++hechas; };
    Equipo<> e(1);
    Equipo<ColaConCerrojo> con_cerrojo(1);
    std::println("{:<26}{:>7}", "", "sumas");
    auto escribe = [](const char* que, double sumas) {
        std::println("{:<26}{:>7.0f}", que, sumas);
    };
    escribe("una tarea", en_sumas(3'000, 1'000, [&] {
        e.las_dos(nada, nada);
    }));
    escribe("con un cerrojo en la cola", en_sumas(3'000, 1'000, [&] {
        con_cerrojo.las_dos(nada, nada);
    }));
    escribe("un hilo", en_sumas(300, 5, [&] { std::jthread h(nada); }));
}
