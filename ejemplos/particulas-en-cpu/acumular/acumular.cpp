// Acumular las cuentas de todos los hilos: uno solo, como en P8, o entre todos.
#include <sched.h>
#include <time.h>

#include "en-paralelo.hpp"

using Reloj = std::chrono::steady_clock;

struct EntreTodos : RejillaEnParalelo {
    std::vector<int> del_tramo;  // cuántas partículas hay en el tramo de celdas de cada hilo

    EntreTodos(std::size_t cuantas, float lado, int hilos)
        : RejillaEnParalelo(cuantas, lado, hilos), del_tramo(hilos) {}

    // region: entre-todos
    // Las celdas de cada hilo son un tramo. Primero se cuenta lo que hay en cada uno.
    void sumar_tramo(int h) {
        const Tramo mias = tramo(celdas(), h, std::ssize(huecos));
        int suma = 0;
        for (const std::vector<int>& del_hilo : huecos)
            for (int c = mias.desde; c < mias.hasta; ++c) suma += del_hilo[c];
        del_tramo[h] = suma;
    }

    // Con los totales, cada hilo sabe en qué sitio empieza su tramo y reparte los de sus celdas.
    void repartir_tramo(int h) {
        const Tramo mias = tramo(celdas(), h, std::ssize(huecos));
        int sitios = std::accumulate(del_tramo.begin(), del_tramo.begin() + h, 0);
        for (int c = mias.desde; c < mias.hasta; ++c) {
            inicio[c] = sitios;
            for (std::vector<int>& del_hilo : huecos) {
                const int suyas = del_hilo[c];
                del_hilo[c] = sitios;
                sitios += suyas;
            }
        }
        if (h + 1 == std::ssize(huecos)) inicio[celdas()] = sitios;
    }
    // endregion
};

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

int main() {
    const int cuantas = 1 << 17, veces = 200;
    const std::vector<Movil> v = partida(cuantas, 2026);
    std::printf("hilos  uno solo  entre todos   ciclos por partícula\n");
    for (const int hilos : {1, 2, 4, 8}) {
        RejillaEnParalelo una(v.size(), lado_para(cuantas), hilos);
        EntreTodos otra(v.size(), lado_para(cuantas), hilos);
        double sola = 1e18;
        std::vector<double> suma(hilos, 1e18), reparte(hilos, 1e18);
        bool iguales = true;
        std::barrier juntos{hilos};
        en_equipo(hilos, [&](int h) {
            const Tramo mias = tramo(cuantas, h, hilos);
            const auto celda = [&](int i) { return una.celda_de(v[i].x, v[i].y); };
            for (int k = 0; k < veces; ++k) {
                una.contar(h, mias, celda);
                otra.contar(h, mias, celda);
                juntos.arrive_and_wait();
                if (h == 0) sola = std::min(sola, ciclos_de([&] { una.acumular(); }));
                juntos.arrive_and_wait();
                suma[h] = std::min(suma[h], ciclos_de([&] { otra.sumar_tramo(h); }));
                juntos.arrive_and_wait();
                reparte[h] = std::min(reparte[h], ciclos_de([&] { otra.repartir_tramo(h); }));
                juntos.arrive_and_wait();
                if (h == 0) iguales = iguales && una.huecos == otra.huecos && una.inicio == otra.inicio;
                juntos.arrive_and_wait();
            }
        });
        const double todos = std::ranges::max(suma) + std::ranges::max(reparte);
        std::printf("%5d %9.2f %12.2f   %s\n", hilos, sola / cuantas, todos / cuantas,
                    iguales ? "los mismos sitios" : "SITIOS DISTINTOS");
    }
}
