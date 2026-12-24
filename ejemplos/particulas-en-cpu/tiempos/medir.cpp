// Mide una versión sin tocar su archivo. Al compilar se dice cuál: -DVERSION='"p3.cpp"'.
//   ./m 10 12 14            ciclos por partícula y paso con 2¹⁰, 2¹² y 2¹⁴ partículas
//   VECINO=1 ./m 10 12 14   con otra copia del programa trabajando en el otro hilo del núcleo
#include <cstdlib>
#include <fstream>
#include <sched.h>
#include <string>
#include <sys/prctl.h>
#include <thread>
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

// region: a-solas
// Un núcleo ejecuta dos hilos a la vez. Esto le pide a Linux que, mientras uno sea nuestro, en el otro no ponga a ningún
// otro programa.
inline void nucleo_para_mi() {
    prctl(PR_SCHED_CORE, PR_SCHED_CORE_CREATE, 0, PR_SCHED_CORE_SCOPE_THREAD_GROUP, 0);
}
// endregion

// Los contadores son de un núcleo, así que no hay que cambiar de sitio.
inline void fijar(int procesador) {
    cpu_set_t uno;
    CPU_ZERO(&uno);
    CPU_SET(procesador, &uno);
    sched_setaffinity(0, sizeof uno, &uno);
}

inline int el_otro_hilo_de(int procesador) {
    std::ifstream dos("/sys/devices/system/cpu/cpu" + std::to_string(procesador) + "/topology/thread_siblings_list");
    int uno, otro;
    char coma;
    dos >> uno >> coma >> otro;
    return uno == procesador ? otro : uno;
}

int main(int argc, char** argv) {
    nucleo_para_mi();
    const int este = sched_getcpu();
    fijar(este);
    if (std::getenv("VECINO"))
        std::thread([otro = el_otro_hilo_de(este)] {
            fijar(otro);
            Caja suya(partida(1 << 12, 1), lado_para(1 << 12), 1);
            for (;;) suya.avanzar(1);
        }).detach();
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
    std::fflush(stdout);
    std::_Exit(0);  // sin esperar al vecino, que no acaba nunca
}
