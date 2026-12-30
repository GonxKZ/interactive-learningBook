// Tres maneras de que otro haga un trabajo que no hace nada.
#include <algorithm>
#include <chrono>
#include <print>
#include <sched.h>
#include <semaphore>
#include <thread>
using reloj = std::chrono::steady_clock;
using microsegundos = std::chrono::duration<double, std::micro>;

std::binary_semaphore hay{0}, hecho{0};
int cuenta;

[[gnu::noinline]] void trabajo() { cuenta++; }

void quedate_en(int cpu) {
    cpu_set_t esta;
    CPU_ZERO(&esta);
    CPU_SET(cpu, &esta);
    sched_setaffinity(0, sizeof esta, &esta);
}

// La mejor de cuatrocientas tandas, en microsegundos por trabajo.
double mide(int veces, void (*haz)()) {
    double mejor = 1e9;
    for (int t = 0; t < 400; t++) {
        auto antes = reloj::now();
        for (int i = 0; i < veces; i++) haz();
        microsegundos tarda = reloj::now() - antes;
        mejor = std::min(mejor, tarda.count() / veces);
    }
    return mejor;
}

// region: maneras
void llamarlo() { trabajo(); }

void crear_un_hilo() { std::jthread otro{trabajo}; }

void darselo_al_que_espera() {
    hay.release();
    hecho.acquire();
}

void el_que_espera(std::stop_token parada) {
    quedate_en(4);
    for (;;) {
        hay.acquire();
        if (parada.stop_requested()) return;
        trabajo();
        hecho.release();
    }
}
// endregion

int main() {
    double creado = mide(5, crear_un_hilo);
    quedate_en(2);
    double llamado = mide(10'000, llamarlo);
    std::jthread obrero{el_que_espera};
    double dado = mide(100, darselo_al_que_espera);
    obrero.request_stop();
    hay.release();
    std::println("llamarlo                {:8.3f} µs", llamado);
    std::println("dárselo al que espera   {:8.3f} µs", dado);
    std::println("crear un hilo           {:8.3f} µs", creado);
}
