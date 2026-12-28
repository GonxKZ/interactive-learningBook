// Cuánto tarda cada manera, en veces lo que tarda un hilo solo. Se
// hacen miles de tandas de unos microsegundos y se tiran las tandas en
// las que el sistema le ha quitado el procesador a alguno.
#include "cuentas.h"

#include <algorithm>
#include <chrono>
#include <print>
#include <sched.h>
#include <string>
#include <sys/resource.h>
#include <thread>
#include <vector>
#include <x86intrin.h>

using Reloj = std::chrono::steady_clock;
constexpr double TIRADA = -1;

long expulsiones() {
    rusage gasto;
    getrusage(RUSAGE_THREAD, &gasto);
    return gasto.ru_nivcsw + gasto.ru_nvcsw;
}

void quedate_en(int cpu) {
    cpu_set_t cual;
    CPU_ZERO(&cual);
    CPU_SET(cpu, &cual);
    sched_setaffinity(0, sizeof cual, &cual);
}

/** Tics que tarda el más lento, en la tanda del medio. */
template <class Casilla>
double tics(int cuantos, auto hace) {
    static const std::string texto(8192, 'a');
    const auto limite = Reloj::now() + std::chrono::seconds(20);
    std::vector<Casilla> casillas(cuantos);
    std::vector<double> suyo(cuantos), buenas;
    std::atomic<long> llegan = 0, salen = 0, acabadas = 0;
    std::atomic<bool> basta = false;
    auto hilo = [&](int yo) {
        quedate_en(yo);
        for (long tanda = 1; !basta; tanda++) {
            llegan++;
            while (llegan < tanda * cuantos) {}
            const long antes = expulsiones();
            const auto empieza = __rdtsc();
            hace(texto, casillas[yo]);
            suyo[yo] = double(__rdtsc() - empieza);
            if (expulsiones() != antes) suyo[yo] = TIRADA;
            salen++;
            if (yo != 0) {
                while (acabadas < tanda) {}
                continue;
            }
            // El primero espera a los demás y apunta la tanda.
            while (salen < tanda * cuantos) {}
            if (std::ranges::min(suyo) != TIRADA)
                buenas.push_back(std::ranges::max(suyo));
            basta = buenas.size() >= 2000 || Reloj::now() > limite;
            acabadas = tanda;
        }
    };
    {
        std::vector<std::jthread> hilos;
        for (int h = 0; h < cuantos; h++) hilos.emplace_back(hilo, h);
    }
    std::ranges::sort(buenas);
    return buenas.empty() ? 0 : buenas[buenas.size() / 2];
}

int main() {
    const double uno = tics<Junta>(1, cuenta<Junta>);
    std::println("{:>6}{:>10}{:>10}{:>14}", "hilos", "juntas", "aparte",
                 "en un local");
    for (int h : {1, 2, 4, 8})
        std::println("{:>6}{:>10.1f}{:>10.1f}{:>14.2f}", h,
                     tics<Junta>(h, cuenta<Junta>) / uno,
                     tics<Aparte>(h, cuenta<Aparte>) / uno,
                     tics<Junta>(h, cuenta_y_apunta<Junta>) / uno);
}
