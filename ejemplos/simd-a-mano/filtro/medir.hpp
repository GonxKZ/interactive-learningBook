#pragma once
#include <algorithm>
#include <chrono>
#include <cstdint>
#include <sched.h>
#include <sys/prctl.h>

// region: fijar
// Deja el programa en el procesador en el que está ahora, y le pide a Linux que no ponga a nadie en el otro hilo del
// núcleo.
inline void fijar() {
    prctl(PR_SCHED_CORE, PR_SCHED_CORE_CREATE, 0, PR_SCHED_CORE_SCOPE_THREAD_GROUP, 0);
    cpu_set_t uno;
    CPU_ZERO(&uno);
    CPU_SET(sched_getcpu(), &uno);
    sched_setaffinity(0, sizeof uno, &uno);
}
// endregion

// region: ciclos
// Ciclos que ha dado este núcleo desde que se encendió.
inline std::uint64_t ciclos() {
    std::uint32_t bajos, altos;
    asm volatile("lfence; rdpru; lfence"
                 : "=a"(bajos), "=d"(altos)
                 : "c"(1));
    return std::uint64_t{altos} << 32 | bajos;
}
// endregion

// region: a-solas
// Un bucle que a solas da una vuelta por ciclo. Si va más despacio, el otro hilo del núcleo está trabajando.
inline bool a_solas() {
    std::uint64_t x = 0, y = 0, z = 0;
    const std::uint64_t antes = ciclos();
    for (int vuelta = 0; vuelta < 500; ++vuelta) asm volatile("inc %0; inc %1; inc %2" : "+r"(x), "+r"(y), "+r"(z));
    return ciclos() - antes < 650;
}
// endregion

// region: por-vuelta
// Los ciclos de la más corta. Se para cuando ha habido veinte veces a solas, o al cabo de un segundo.
template <class Trabajo>
double la_mas_corta(Trabajo trabajo) {
    const auto fin = std::chrono::steady_clock::now() + std::chrono::seconds(1);
    double mejor = 1e18;
    for (int buenas = 0; buenas < 20 && std::chrono::steady_clock::now() < fin;) {
        const bool solo = a_solas();
        const std::uint64_t antes = ciclos();
        auto sale = trabajo();
        asm volatile("" : : "r,m"(sale) : "memory");
        mejor = std::min(mejor, double(ciclos() - antes));
        buenas += solo && a_solas();
    }
    return mejor;
}

// Lo que tarda cada vuelta. Se resta lo que cuesta medir una función que no hace nada.
template <class Trabajo>
double por_vuelta(int vueltas, Trabajo trabajo) {
    static const double vacia = la_mas_corta([] { return 0; });
    return (la_mas_corta(trabajo) - vacia) / vueltas;
}
// endregion
