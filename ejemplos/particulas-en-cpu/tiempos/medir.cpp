// Mide una versión sin tocar su archivo. Al compilar se dice cuál: -DVERSION='"p3.cpp"'.
//   ./m 10 12 14            ciclos por partícula y paso con 2¹⁰, 2¹² y 2¹⁴ partículas
//   CAJAS=4 ./m 8           con cuatro cajas de 2⁸ que avanzan un paso cada una, por turnos
//   VECINO=1 ./m 10 12 14   con otra copia del programa trabajando en el otro hilo del núcleo
#include <cstdlib>
#include <deque>
#include <fstream>
#include <sched.h>
#include <string>
#include <sys/prctl.h>
#include <sys/resource.h>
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

// Las veces que el sistema ha quitado a este hilo del procesador.
inline long paradas() {
    rusage uso;
    getrusage(RUSAGE_THREAD, &uso);
    return uso.ru_nvcsw + uso.ru_nivcsw;
}

struct Medida {
    double ciclos;
    bool de_un_tiron;
};

// region: ciclos
// Los ciclos que gasta este hilo en hacer algo. El contador 1 avanza al ritmo del núcleo mientras el núcleo trabaja, así
// que si nadie ha interrumpido son justo los suyos. Si ha habido otro programa en medio, también lleva los de ese.
// Entonces se cuenta lo que ha corrido este hilo, y a cuánto iba el núcleo lo dice el cociente con el contador 0, que
// avanza al ritmo del reloj fijo.
template <class Trabajo>
Medida ciclos_de(Trabajo trabajo) {
    static const double fijos = fijos_por_segundo();
    const long veces = paradas();
    const std::uint64_t fijo = contador(0), dado = contador(1);
    const double antes = corridos();
    trabajo();
    const double segundos = corridos() - antes, ciclos = double(contador(1) - dado);
    const double reloj = double(contador(0) - fijo);
    if (paradas() == veces) return {ciclos, true};
    return {segundos * fijos * ciclos / reloj, false};
}
// endregion

// region: a-solas
// Un núcleo ejecuta dos hilos a la vez. Esto le pide a Linux que, mientras uno sea nuestro, en el otro no ponga a ningún
// otro programa.
inline void nucleo_para_mi() {
    if (prctl(PR_SCHED_CORE, PR_SCHED_CORE_CREATE, 0, PR_SCHED_CORE_SCOPE_THREAD_GROUP, 0) != 0)
        std::perror("cuidado, en el otro hilo del núcleo puede haber alguien");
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

// Aparte de lo que mide. Dentro de main, GCC compila los pasos de una manera u otra según lo que haya alrededor.
[[gnu::noinline]] void dar_pasos(Caja& caja, int pasos) { caja.avanzar(pasos); }

int main(int argc, char** argv) {
    nucleo_para_mi();
    const int este = sched_getcpu();
    fijar(este);
    if (std::getenv("VECINO"))
        std::thread([otro = el_otro_hilo_de(este)] {
            fijar(otro);
            Caja suya(partida(1 << 12, 1), lado_para(1 << 12), 1);
            for (;;) dar_pasos(suya, 1);
        }).detach();
    const char* dichas = std::getenv("CAJAS");
    const int cajas = dichas ? std::atoi(dichas) : 1;
    for (int a = 1; a < argc; ++a) {
        const int cuantas = 1 << std::atoi(argv[a]);
        const int pasos = cajas > 1 ? 1 : std::max(1, (1 << 11) / cuantas);
        std::deque<Caja> todas;
        for (int k = 0; k < cajas; ++k) todas.emplace_back(partida(cuantas, 2026 + k), lado_para(cuantas), 1);
        const bool muchas = cuantas > 1 << 17;  // con un millón, cada paso dura cerca de un segundo
        for (Caja& caja : todas) dar_pasos(caja, muchas ? 4 : 10);
        // La vez más corta. Si alguna ha salido de un tirón, solo cuentan esas.
        Medida mejor{1e18, false};
        const auto fin = Reloj::now() + std::chrono::seconds(1);
        for (int vez = 0; vez < (muchas ? 3 : 5) || Reloj::now() < fin; ++vez) {
            const Medida una = ciclos_de([&] {
                for (Caja& caja : todas) dar_pasos(caja, pasos);
            });
            if (una.de_un_tiron > mejor.de_un_tiron ||
                (una.de_un_tiron == mejor.de_un_tiron && una.ciclos < mejor.ciclos))
                mejor = una;
        }
        std::printf("%8.0f", mejor.ciclos / pasos / cuantas / cajas);
        std::fflush(stdout);
    }
    std::printf("\n");
    std::fflush(stdout);
    std::_Exit(0);  // sin esperar al vecino, que no acaba nunca
}
