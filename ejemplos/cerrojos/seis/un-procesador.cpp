// Cuatro hilos en un solo procesador. Cada uno entra 25 veces y trabaja
// un milisegundo dentro, así que lo útil son 100 ms de procesador.
#include "cerrojos.h"
#include <print>
#include <sched.h>
#include <thread>
#include <time.h>
#include <vector>

double lleva(clockid_t reloj) { // milisegundos de procesador
    timespec t;
    clock_gettime(reloj, &t);
    return 1e3 * t.tv_sec + 1e-6 * t.tv_nsec;
}

template <class Cerrojo>
void fila(const char* nombre) {
    static Cerrojo c;
    const double antes = lleva(CLOCK_PROCESS_CPUTIME_ID);
    {
        std::vector<std::jthread> grupo;
        for (int yo = 0; yo < 4; yo++)
            grupo.emplace_back([&] {
                cpu_set_t esta;
                CPU_ZERO(&esta);
                CPU_SET(2, &esta);
                sched_setaffinity(0, sizeof esta, &esta);
                for (int i = 0; i < 25; i++) {
                    std::lock_guard mientras{c};
                    double desde = lleva(CLOCK_THREAD_CPUTIME_ID);
                    while (lleva(CLOCK_THREAD_CPUTIME_ID) < desde + 1) {}
                }
            });
    }
    std::println("{:14}{:6.0f} ms", nombre,
                 lleva(CLOCK_PROCESS_CPUTIME_ID) - antes);
}

int main(int cuantos, char**) {
    fila<Intercambio>("intercambio");
    if (cuantos > 1) return fila<std::mutex>("std::mutex"), 0;
    fila<LeerAntes>("leer antes");
    fila<Tiquetes>("tiquetes");
    fila<Mcs>("MCS");
    fila<Cede>("cede");
    fila<Duerme>("duerme");
    fila<DosFases>("dos fases");
    fila<std::mutex>("std::mutex");
}
