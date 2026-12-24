// Mide una versión sin tocar su archivo. Al compilar se dice cuál: -DVERSION='"p3.cpp"'.
//   ./m 10 12 14   ciclos por partícula y paso con 2¹⁰, 2¹² y 2¹⁴ partículas
#include <sched.h>
#include <time.h>

#define main programa_suelto
#include VERSION
#undef main

using Reloj = std::chrono::steady_clock;

inline std::uint64_t contador(unsigned cual) {
    std::uint32_t bajos, altos;
    asm volatile("lfence; rdpru; lfence" : "=a"(bajos), "=d"(altos) : "c"(cual));
    return std::uint64_t{altos} << 32 | bajos;
}

// Los segundos que ha corrido este hilo. No cuentan los ratos en que el sistema lo tiene parado.
inline double corridos() {
    timespec t;
    clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t);
    return t.tv_sec + t.tv_nsec * 1e-9;
}

// Lo que avanza en un segundo el reloj fijo del procesador, el que va siempre igual.
inline double fijos_por_segundo() {
    const auto antes = Reloj::now();
    const std::uint64_t desde = __builtin_ia32_rdtsc();
    while (Reloj::now() - antes < std::chrono::milliseconds(50)) {}
    return double(__builtin_ia32_rdtsc() - desde) / std::chrono::duration<double>(Reloj::now() - antes).count();
}

// region: ciclos
// Los ciclos que gasta este hilo en hacer algo. El contador 0 avanza al ritmo del reloj fijo y el 1 al del
// núcleo, los dos solo cuando el núcleo trabaja. Su cociente dice a cuánto iba.
template <class Trabajo>
double ciclos_de(Trabajo trabajo) {
    static const double fijos = fijos_por_segundo();
    const std::uint64_t fijo = contador(0), dado = contador(1);
    const double antes = corridos();
    trabajo();
    const double segundos = corridos() - antes;
    return segundos * fijos * double(contador(1) - dado) / double(contador(0) - fijo);
}
// endregion

int main(int argc, char** argv) {
    cpu_set_t este;
    CPU_ZERO(&este);
    CPU_SET(sched_getcpu(), &este);
    sched_setaffinity(0, sizeof este, &este);  // los contadores son de un núcleo: no hay que cambiar de sitio
    for (int a = 1; a < argc; ++a) {
        const int cuantas = 1 << std::atoi(argv[a]), pasos = std::max(2, (1 << 14) / cuantas);
        Caja caja(partida(cuantas, 2026), lado_para(cuantas), 1);
        const bool muchas = cuantas > 1 << 17;  // con un millón, cada paso dura cerca de un segundo
        caja.avanzar(muchas ? 4 : 10);
        double mejor = 1e18;
        const auto fin = Reloj::now() + std::chrono::seconds(1);
        for (int vez = 0; vez < (muchas ? 3 : 5) || Reloj::now() < fin; ++vez)
            mejor = std::min(mejor, ciclos_de([&] { caja.avanzar(pasos); }));
        std::printf("%8.0f", mejor / pasos / cuantas);
        std::fflush(stdout);
    }
    std::printf("\n");
}
