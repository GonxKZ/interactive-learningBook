// Un paso de P9 con un reloj en cada fase. Las cuentas y el reparto son los de sus archivos.
#include <sched.h>
#include <time.h>

#include <array>

#include "avx512.hpp"
#include "en-paralelo.hpp"

using Reloj = std::chrono::steady_clock;

inline std::uint64_t contador(unsigned cual) {
    std::uint32_t bajos, altos;
    asm volatile("lfence; rdpru; lfence" : "=a"(bajos), "=d"(altos) : "c"(cual));
    return std::uint64_t{altos} << 32 | bajos;
}

inline double corridos() {
    timespec t;
    clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t);
    return t.tv_sec + t.tv_nsec * 1e-9;
}

inline double fijos_por_segundo() {
    const auto antes = Reloj::now();
    const std::uint64_t desde = __builtin_ia32_rdtsc();
    while (Reloj::now() - antes < std::chrono::milliseconds(50)) {}
    return double(__builtin_ia32_rdtsc() - desde) / std::chrono::duration<double>(Reloj::now() - antes).count();
}
const double FIJOS = fijos_por_segundo();

// Los ciclos que gasta este hilo en hacer algo. Si a mitad ha cambiado de núcleo, los contadores no valen.
template <class Trabajo>
double ciclos_de(Trabajo trabajo) {
    const int donde = sched_getcpu();
    const std::uint64_t fijo = contador(0), dado = contador(1);
    const double antes = corridos();
    trabajo();
    const double segundos = corridos() - antes;
    const double ritmo = double(contador(1) - dado) / double(contador(0) - fijo);
    return donde == sched_getcpu() ? segundos * FIJOS * ritmo : 1e18;
}

constexpr int FASES = 5;

struct Medida {
    std::array<double, FASES> fase{};  // la del hilo más lento, en ciclos
    double camino = 0, reloj = 0;      // la suma de las cinco, y los nanosegundos de un paso
};

Medida medir(int cuantas, int pasos, int hilos) {
    const float lado = lado_para(cuantas);
    const std::vector<Movil> todas = partida(cuantas, 2026);
    RejillaEnParalelo rejilla(todas.size(), lado, hilos);
    Particulas p(todas), otra(todas);
    Columna<float> fx(todas.size()), fy(todas.size());
    std::vector<std::array<double, FASES>> mejor(hilos);
    for (auto& del_hilo : mejor) del_hilo.fill(1e18);
    std::vector<double> reloj(pasos);
    std::barrier juntos{hilos};

    // region: paso
    en_equipo(hilos, [&](int h) {
        const Tramo mias = tramo(cuantas, h, hilos), mis_celdas = tramo(rejilla.celdas(), h, hilos);
        for (int k = 0; k < pasos; ++k) {
            const auto empieza = Reloj::now();
            int cual = 0;
            const auto fase = [&](auto trabajo) {
                mejor[h][cual] = std::min(mejor[h][cual], ciclos_de(trabajo));
                ++cual;
                juntos.arrive_and_wait();
            };
            fase([&] { rejilla.contar(h, mias, [&](int i) { return rejilla.celda_de(p.x[i], p.y[i]); }); });
            fase([&] { if (h == 0) rejilla.acumular(); });
            fase([&] { for (int i = mias.desde; i < mias.hasta; ++i) otra.poner(rejilla.sitio_para(h, i), p, i); });
            if (h == 0) std::swap(p, otra);
            juntos.arrive_and_wait();
            fase([&] { for (int c = mis_celdas.desde; c < mis_celdas.hasta; ++c) fuerzas_de_celda(rejilla, c, p, fx.data(), fy.data()); });
            fase([&] { mover_partes(p, rejilla.inicio[mis_celdas.desde], rejilla.inicio[mis_celdas.hasta], fx.data(), fy.data(), lado); });
            if (h == 0) reloj[k] = std::chrono::duration<double, std::nano>(Reloj::now() - empieza).count();
        }
    });
    // endregion

    Medida m;
    for (int f = 0; f < FASES; ++f) {
        for (const auto& del_hilo : mejor) m.fase[f] = std::max(m.fase[f], del_hilo[f]);
        m.camino += m.fase[f];
    }
    std::ranges::sort(reloj);
    m.reloj = reloj[pasos / 2];
    return m;
}

int main(int argc, char** argv) {
    const int cuantas = 1 << 17, pasos = argc > 1 ? std::atoi(argv[1]) : 100;
    std::printf("hilos   contar  acumular  copiar  fuerzas  mover   en total    veces   reloj\n");
    Medida uno;
    for (const int hilos : {1, 2, 4, 8}) {
        const Medida m = medir(cuantas, pasos, hilos);
        if (hilos == 1) uno = m;
        std::printf("%5d %8.2f %9.2f %7.2f %8.2f %6.2f %10.2f %8.1f %7.1f\n", hilos, m.fase[0] / cuantas,
                    m.fase[1] / cuantas, m.fase[2] / cuantas, m.fase[3] / cuantas, m.fase[4] / cuantas,
                    m.camino / cuantas, uno.camino / m.camino, uno.reloj / m.reloj);
    }
}
