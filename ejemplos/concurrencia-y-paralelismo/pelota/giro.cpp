// La misma pelota sin semáforos: quien espera mira el turno sin parar.
#include <algorithm>
#include <atomic>
#include <chrono>
#include <immintrin.h>
#include <print>
#include <sched.h>
#include <thread>
using reloj = std::chrono::steady_clock;
using nanosegundos = std::chrono::duration<double, std::nano>;

constexpr int tandas = 2000, vueltas = 200;
std::atomic<int> turno;

void quedate_en(int cpu) {
    cpu_set_t esta;
    CPU_ZERO(&esta);
    CPU_SET(cpu, &esta);
    sched_setaffinity(0, sizeof esta, &esta);
}

// region: girar
template <bool con_pausa>
void espera(int el_mio) {
    while (turno.load(std::memory_order_acquire) != el_mio)
        if (con_pausa) _mm_pause();
}

template <bool con_pausa>
void devuelve(int cpu) {
    quedate_en(cpu);
    for (int i = 0; i < tandas * vueltas; i++) {
        espera<con_pausa>(1);
        turno.store(0, std::memory_order_release);
    }
}
// endregion

template <bool con_pausa>
void saca(int cpu, double& mejor) {
    quedate_en(cpu);
    for (int t = 0; t < tandas; t++) {
        auto antes = reloj::now();
        for (int i = 0; i < vueltas; i++) {
            turno.store(1, std::memory_order_release);
            espera<con_pausa>(0);
        }
        nanosegundos tarda = reloj::now() - antes;
        mejor = std::min(mejor, tarda.count() / vueltas);
    }
}

template <bool con_pausa>
double mide(int una, int otra) {
    double mejor = 1e9;
    {
        std::jthread a{devuelve<con_pausa>, otra};
        std::jthread b{saca<con_pausa>, una, std::ref(mejor)};
    }
    return mejor;
}

int main() {
    std::println("                         sin pausa  con pausa");
    std::println("dos del mismo núcleo     {:6.0f} ns  {:6.0f} ns",
                 mide<false>(2, 10), mide<true>(2, 10));
    std::println("dos de núcleos distintos {:6.0f} ns  {:6.0f} ns",
                 mide<false>(2, 4), mide<true>(2, 4));
}
