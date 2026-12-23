// Dos hilos se pasan el turno con dos semáforos.
#include <algorithm>
#include <chrono>
#include <print>
#include <sched.h>
#include <semaphore>
#include <sys/resource.h>
#include <thread>
using reloj = std::chrono::steady_clock;
using microsegundos = std::chrono::duration<double, std::micro>;

#ifndef TANDAS
#define TANDAS 400
#endif
constexpr int tandas = TANDAS, vueltas = 100;
std::binary_semaphore ida{0}, vuelta{0};

void quedate_en(int cpu) {
    cpu_set_t esta;
    CPU_ZERO(&esta);
    CPU_SET(cpu, &esta);
    sched_setaffinity(0, sizeof esta, &esta);
}

// region: pelota
void devuelve(int cpu) {
    quedate_en(cpu);
    for (int i = 0; i < tandas * vueltas; i++) {
        ida.acquire();
        vuelta.release();
    }
}

// Lo que tarda una ida y vuelta en la mejor tanda, en microsegundos.
void saca(int cpu, double& mejor) {
    quedate_en(cpu);
    for (int t = 0; t < tandas; t++) {
        auto antes = reloj::now();
        for (int i = 0; i < vueltas; i++) {
            ida.release();
            vuelta.acquire();
        }
        microsegundos tarda = reloj::now() - antes;
        mejor = std::min(mejor, tarda.count() / vueltas);
    }
}
// endregion

double mide(int una, int otra) {
    double mejor = 1e9;
    {
        std::jthread a{devuelve, otra};
        std::jthread b{saca, una, std::ref(mejor)};
    }
    return mejor;
}

int main() {
    double mismo = mide(2, 2), hermanos = mide(2, 10), lejos = mide(2, 4);
    std::println("un procesador            {:6.2f} µs", mismo);
    std::println("dos del mismo núcleo     {:6.2f} µs", hermanos);
    std::println("dos de núcleos distintos {:6.2f} µs", lejos);
}
