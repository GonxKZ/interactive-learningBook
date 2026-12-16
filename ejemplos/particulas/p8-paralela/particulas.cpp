// P8 · Paralela en 8 núcleos físicos (configurable con `--hilos H`): reparto estático con
// fronteras en múltiplos de 64 B (16 floats), histogramas privados alineados a 64 B, suma de
// prefijos determinista y reparto estable en paralelo con `std::barrier`. Misma huella SHA-256
// bit a bit que P1 para cualquier número de hilos.
//
// Compilar: g++ -std=c++23 -O2 -Wall -Wextra -Werror -ffp-contract=off -pthread particulas.cpp -o p8
#include <pthread.h>
#include <sched.h>

#include <algorithm>
#include <barrier>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <memory>
#include <thread>
#include <vector>

constexpr float DENSIDAD = 4.0f;
constexpr float RIGIDEZ = 64.0f;
constexpr float GRAVEDAD = 1.0f;
constexpr float DT = 1.0f / 128.0f;

template <typename T>
struct ArrayAlineado {
    struct Liberar { void operator()(T* ptr) const noexcept { std::free(ptr); } };
    std::unique_ptr<T[], Liberar> datos;
    explicit ArrayAlineado(size_t n = 0) {
        if (n == 0) return;
        size_t bytes = ((n * sizeof(T) + 63u) / 64u) * 64u;
        datos.reset(static_cast<T*>(std::aligned_alloc(64, bytes)));
    }
    T& operator[](size_t i) noexcept { return datos[i]; }
    const T& operator[](size_t i) const noexcept { return datos[i]; }
    T* data() noexcept { return datos.get(); }
    const T* data() const noexcept { return datos.get(); }
};

static uint32_t mulberry32(uint32_t& s) {
    uint32_t z = (s += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}
static float uniforme(uint32_t& s) { return static_cast<float>(mulberry32(s) >> 8) / 16777216.0f; }

static void rebotar(float& x, float& v, float lado) {
    if (x < 0.0f) { x = -x; v = -v; }
    if (x > lado) { x = (lado + lado) - x; v = -v; }
}

static void fijar_nucleo(int cpu) {
    cpu_set_t conjunto;
    CPU_ZERO(&conjunto);
    CPU_SET(cpu, &conjunto);
    (void)pthread_setaffinity_np(pthread_self(), sizeof conjunto, &conjunto);
}

struct CajaParalela {
    int cuantas;
    int hilos;
    float lado;
    int celdas_por_lado;
    int total_celdas;
    int paso_hist;  // múltiplo de 16 ints (64 B) para que no haya compartición falsa entre histogramas
    ArrayAlineado<uint32_t> id, id2;
    ArrayAlineado<float> x, y, vx, vy, x2, y2, vx2, vy2;
    ArrayAlineado<int> celda;
    ArrayAlineado<float> fx, fy;
    ArrayAlineado<int> hist;
    std::vector<int> inicio;
    std::vector<int> corte;  // fronteras de cada hilo en múltiplos de 16 partículas (64 B)

    CajaParalela(int n, int num_hilos)
        : cuantas(n),
          hilos(std::max(1, num_hilos)),
          lado(std::sqrt(static_cast<float>(n) / DENSIDAD)),
          celdas_por_lado(static_cast<int>(lado) > 0 ? static_cast<int>(lado) : 1),
          total_celdas(celdas_por_lado * celdas_por_lado),
          paso_hist(((total_celdas + 15) / 16) * 16),
          id(static_cast<size_t>(n)), id2(static_cast<size_t>(n)),
          x(static_cast<size_t>(n)), y(static_cast<size_t>(n)),
          vx(static_cast<size_t>(n)), vy(static_cast<size_t>(n)),
          x2(static_cast<size_t>(n)), y2(static_cast<size_t>(n)),
          vx2(static_cast<size_t>(n)), vy2(static_cast<size_t>(n)),
          celda(static_cast<size_t>(n)),
          fx(static_cast<size_t>(n)), fy(static_cast<size_t>(n)),
          hist(static_cast<size_t>(hilos) * static_cast<size_t>(paso_hist)),
          inicio(static_cast<size_t>(total_celdas + 1)),
          corte(static_cast<size_t>(hilos + 1)) {
        corte[0] = 0;
        for (int t = 1; t < hilos; ++t) {
            int bruto = static_cast<int>((static_cast<long long>(n) * t) / hilos);
            corte[static_cast<size_t>(t)] = std::min(n, ((bruto + 15) / 16) * 16);
        }
        corte[static_cast<size_t>(hilos)] = n;
    }

    void llenar(uint32_t semilla) {
        uint32_t s = semilla;
        for (size_t i = 0; i < static_cast<size_t>(cuantas); ++i) {
            id[i] = static_cast<uint32_t>(i);
            x[i] = uniforme(s) * lado;
            y[i] = uniforme(s) * lado;
            vx[i] = uniforme(s) - 0.5f;
            vy[i] = uniforme(s) - 0.5f;
        }
    }

    int celda_de(float px, float py) const {
        int ultima = celdas_por_lado - 1;
        int cx = static_cast<int>(px), cy = static_cast<int>(py);
        if (cx < 0) cx = 0;
        if (cy < 0) cy = 0;
        if (cx > ultima) cx = ultima;
        if (cy > ultima) cy = ultima;
        return cy * celdas_por_lado + cx;
    }

    // region: pasos-paralelos
    void ejecutar_pasos(int pasos) {
        if (pasos <= 0) return;
        int fase = 0;
        auto al_llegar = [&]() noexcept {
            if (fase == 0) {
                // Suma de prefijos determinista: cada hilo recibe su hueco exacto dentro de cada celda.
                int acum = 0;
                for (int c = 0; c < total_celdas; ++c) {
                    inicio[static_cast<size_t>(c)] = acum;
                    for (int t = 0; t < hilos; ++t) {
                        int& h = hist[static_cast<size_t>(t) * static_cast<size_t>(paso_hist) + static_cast<size_t>(c)];
                        int cuenta = h;
                        h = acum;
                        acum += cuenta;
                    }
                }
                inicio[static_cast<size_t>(total_celdas)] = acum;
            } else if (fase == 1) {
                std::swap(id, id2);
                std::swap(x, x2); std::swap(y, y2);
                std::swap(vx, vx2); std::swap(vy, vy2);
            }
            fase = (fase + 1) % 3;
        };

        std::barrier barrera(hilos, al_llegar);
        int max_cpus = static_cast<int>(std::thread::hardware_concurrency());

        auto trabajador = [&](int tid) {
            if (max_cpus > 0) fijar_nucleo(tid % max_cpus);
            int p0 = corte[static_cast<size_t>(tid)];
            int p1 = corte[static_cast<size_t>(tid + 1)];
            int* hloc = hist.data() + static_cast<size_t>(tid) * static_cast<size_t>(paso_hist);
            int n = celdas_por_lado;

            for (int k = 0; k < pasos; ++k) {
                // 1. Histograma local por hilo.
                std::memset(hloc, 0, static_cast<size_t>(total_celdas) * sizeof(int));
                for (int i = p0; i < p1; ++i) {
                    int c = celda_de(x[static_cast<size_t>(i)], y[static_cast<size_t>(i)]);
                    celda[static_cast<size_t>(i)] = c;
                    hloc[c]++;
                }
                barrera.arrive_and_wait();

                // 2. Reparto estable paralelo: el hilo menor siempre escribe antes dentro de cada celda.
                for (int i = p0; i < p1; ++i) {
                    size_t d = static_cast<size_t>(hloc[celda[static_cast<size_t>(i)]]++);
                    size_t si = static_cast<size_t>(i);
                    id2[d] = id[si];
                    x2[d] = x[si]; y2[d] = y[si];
                    vx2[d] = vx[si]; vy2[d] = vy[si];
                }
                barrera.arrive_and_wait();

                // 3. Fuerzas e integración sobre la franja alineada [p0, p1) del hilo.
                for (int i = p0; i < p1; ++i) {
                    float xi = x[static_cast<size_t>(i)], yi = y[static_cast<size_t>(i)];
                    int c = celda_de(xi, yi);
                    int cx = c % n, cy = c / n;
                    float fxi = 0.0f, fyi = 0.0f;
                    for (int dy = -1; dy <= 1; ++dy) {
                        int vy_c = cy + dy;
                        if (vy_c < 0 || vy_c >= n) continue;
                        for (int dx = -1; dx <= 1; ++dx) {
                            int vx_c = cx + dx;
                            if (vx_c < 0 || vx_c >= n) continue;
                            int v = vy_c * n + vx_c;
                            for (int j = inicio[static_cast<size_t>(v)]; j < inicio[static_cast<size_t>(v + 1)]; ++j) {
                                if (j == i) continue;
                                float ddx = xi - x[static_cast<size_t>(j)];
                                float ddy = yi - y[static_cast<size_t>(j)];
                                float r2 = ddx * ddx + ddy * ddy;
                                if (r2 < 1.0f) {
                                    float w = 1.0f - r2;
                                    float f = RIGIDEZ * w * w;
                                    fxi = fxi + f * ddx;
                                    fyi = fyi + f * ddy;
                                }
                            }
                        }
                    }
                    fx[static_cast<size_t>(i)] = fxi;
                    fy[static_cast<size_t>(i)] = fyi;
                }
                barrera.arrive_and_wait();

                for (int i = p0; i < p1; ++i) {
                    size_t si = static_cast<size_t>(i);
                    vx[si] = vx[si] + fx[si] * DT;
                    vy[si] = vy[si] + (fy[si] - GRAVEDAD) * DT;
                    x[si] = x[si] + vx[si] * DT;
                    y[si] = y[si] + vy[si] * DT;
                    rebotar(x[si], vx[si], lado);
                    rebotar(y[si], vy[si], lado);
                }
                // La iteración siguiente empieza leyendo x,y de su misma franja [p0, p1) sin carreras.
            }
        };

        std::vector<std::thread> grupo;
        grupo.reserve(static_cast<size_t>(hilos - 1));
        for (int t = 1; t < hilos; ++t) grupo.emplace_back(trabajador, t);
        trabajador(0);
        for (auto& h : grupo) h.join();
    }
    // endregion

    void volcar() {
        for (int i = 0; i < cuantas; ++i) celda[id[static_cast<size_t>(i)]] = i;
        for (int k = 0; k < cuantas; ++k) {
            size_t i = static_cast<size_t>(celda[static_cast<size_t>(k)]);
            uint32_t bx, by, bvx, bvy;
            std::memcpy(&bx, &x[i], 4); std::memcpy(&by, &y[i], 4);
            std::memcpy(&bvx, &vx[i], 4); std::memcpy(&bvy, &vy[i], 4);
            std::printf("%u %08x %08x %08x %08x\n", id[i], bx, by, bvx, bvy);
        }
    }
};

int main(int argc, char** argv) {
    if (argc < 4) {
        std::fprintf(stderr, "uso: %s CUANTAS PASOS SEMILLA [--hilos H] [--medir REPS]\n", argv[0]);
        return 2;
    }
    int cuantas = std::atoi(argv[1]);
    int pasos = std::atoi(argv[2]);
    uint32_t semilla = static_cast<uint32_t>(std::strtoul(argv[3], nullptr, 10));
    int hilos = 8;
    bool medir = false;
    int reps = 5;
    for (int a = 4; a < argc; ++a) {
        if (std::strcmp(argv[a], "--hilos") == 0 && a + 1 < argc) {
            hilos = std::atoi(argv[++a]);
        } else if (std::strcmp(argv[a], "--medir") == 0) {
            medir = true;
            if (a + 1 < argc && argv[a + 1][0] != '-') reps = std::atoi(argv[++a]);
        }
    }

    CajaParalela caja(cuantas, hilos);
    if (!medir) {
        caja.llenar(semilla);
        caja.ejecutar_pasos(pasos);
        caja.volcar();
        return 0;
    }
    caja.llenar(semilla);
    caja.ejecutar_pasos(1);
    for (int r = 0; r < reps; ++r) {
        caja.llenar(semilla);
        auto t0 = std::chrono::steady_clock::now();
        caja.ejecutar_pasos(pasos);
        double ns = std::chrono::duration<double, std::nano>(std::chrono::steady_clock::now() - t0).count();
        std::printf("%.3f\n", ns / (static_cast<double>(cuantas) * pasos));
    }
    return 0;
}
