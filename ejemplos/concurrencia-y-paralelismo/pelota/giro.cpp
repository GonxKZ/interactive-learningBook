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
enum class Con { nada, pausa, sumas };

template <Con que>
void espera(int el_mio) {
    while (turno.load(std::memory_order_acquire) != el_mio) {
        if (que == Con::pausa) _mm_pause();
        if (que == Con::sumas)
            asm volatile(".rept 60\n lea 1(%%rax), %%rcx\n .endr" ::
                             : "rcx");
    }
}

template <Con que>
void devuelve(int cpu) {
    quedate_en(cpu);
    for (int i = 0; i < tandas * vueltas; i++) {
        espera<que>(1);
        turno.store(0, std::memory_order_release);
    }
}
// endregion

template <Con que>
void saca(int cpu, double& mejor) {
    quedate_en(cpu);
    for (int t = 0; t < tandas; t++) {
        auto antes = reloj::now();
        for (int i = 0; i < vueltas; i++) {
            turno.store(1, std::memory_order_release);
            espera<que>(0);
        }
        nanosegundos tarda = reloj::now() - antes;
        mejor = std::min(mejor, tarda.count() / vueltas);
    }
}

template <Con que>
double mide(int una, int otra) {
    double mejor = 1e9;
    {
        std::jthread a{devuelve<que>, otra};
        std::jthread b{saca<que>, una, std::ref(mejor)};
    }
    return mejor;
}

void fila(const char* donde, int una, int otra) {
    std::println("{:26} {:6.0f} ns {:6.0f} ns {:6.0f} ns", donde,
                 mide<Con::nada>(una, otra), mide<Con::pausa>(una, otra),
                 mide<Con::sumas>(una, otra));
}

int main() {
    std::println("{:26} {:>9} {:>9} {:>9}", "", "sin nada", "pausa",
                 "60 sumas");
    fila("dos del mismo núcleo", 2, 10);
    fila("dos de núcleos distintos", 2, 4);
}
