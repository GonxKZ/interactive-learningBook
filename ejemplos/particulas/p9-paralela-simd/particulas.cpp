// P9 · Paralela + SIMD: junta la rejilla determinista en paralelo con `std::barrier` de P8 con el
// núcleo AVX-512 enmascarado de 16 carriles de P6. Cada hilo procesa una franja [p0, p1) con
// fronteras en múltiplos de 16 partículas (64 B), sin compartición falsa y con la misma huella
// SHA-256 bit a bit que P1 para cualquier número de hilos.
//
// Compilar: g++ -std=c++23 -O3 -march=znver4 -Wall -Wextra -Werror -ffp-contract=off -pthread particulas.cpp -o p9
#include <immintrin.h>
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

static void fijar_nucleo(int cpu) {
    cpu_set_t conjunto;
    CPU_ZERO(&conjunto);
    CPU_SET(cpu, &conjunto);
    (void)pthread_setaffinity_np(pthread_self(), sizeof conjunto, &conjunto);
}

struct CajaParalelaSimd {
    int cuantas;
    int hilos;
    float lado;
    int celdas_por_lado;
    int total_celdas;
    int paso_hist;
    ArrayAlineado<uint32_t> id, id2;
    ArrayAlineado<float> x, y, vx, vy, x2, y2, vx2, vy2;
    ArrayAlineado<int> celda;
    ArrayAlineado<float> fx, fy;
    ArrayAlineado<int> hist;
    std::vector<int> inicio;
    std::vector<int> corte;

    CajaParalelaSimd(int n, int num_hilos)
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

    // region: nucleo-p9
    void fuerzas_franja_avx512(int p0, int p1) {
        if (p0 >= p1) return;
        const __m512 v_uno = _mm512_set1_ps(1.0f);
        const __m512 v_rigidez = _mm512_set1_ps(RIGIDEZ);
        const __m512i v_ramp = _mm512_setr_epi32(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15);
        int n = celdas_por_lado;
        const float* __restrict__ xp = x.data();
        const float* __restrict__ yp = y.data();
        float* __restrict__ fxp = fx.data();
        float* __restrict__ fyp = fy.data();

        // Primera celda que toca p0 (búsqueda binaria sobre `inicio`).
        int c_ini = static_cast<int>(
            std::upper_bound(inicio.begin(), inicio.begin() + total_celdas, p0) - inicio.begin() - 1
        );
        if (c_ini < 0) c_ini = 0;

        for (int c = c_ini; c < total_celdas; ++c) {
            int c_desde = inicio[static_cast<size_t>(c)];
            if (c_desde >= p1) break;
            int c_hasta = inicio[static_cast<size_t>(c + 1)];
            int desde = std::max(c_desde, p0);
            int hasta = std::min(c_hasta, p1);
            if (desde >= hasta) continue;
            int cx = c % n, cy = c / n;

            for (int base = desde; base < hasta; base += 16) {
                int quedan = hasta - base;
                __mmask16 cola = (quedan >= 16) ? __mmask16{0xFFFFu}
                                                : static_cast<__mmask16>((1u << quedan) - 1u);
                __m512 xi = _mm512_maskz_loadu_ps(cola, xp + base);
                __m512 yi = _mm512_maskz_loadu_ps(cola, yp + base);
                __m512 fxi = _mm512_setzero_ps();
                __m512 fyi = _mm512_setzero_ps();
                __m512i v_i = _mm512_add_epi32(_mm512_set1_epi32(base), v_ramp);

                for (int dy = -1; dy <= 1; ++dy) {
                    int vy_c = cy + dy;
                    if (vy_c < 0 || vy_c >= n) continue;
                    for (int dx = -1; dx <= 1; ++dx) {
                        int vx_c = cx + dx;
                        if (vx_c < 0 || vx_c >= n) continue;
                        int v = vy_c * n + vx_c;
                        for (int j = inicio[static_cast<size_t>(v)]; j < inicio[static_cast<size_t>(v + 1)]; ++j) {
                            __m512 ddx = _mm512_sub_ps(xi, _mm512_set1_ps(xp[j]));
                            __m512 ddy = _mm512_sub_ps(yi, _mm512_set1_ps(yp[j]));
                            __m512 r2 = _mm512_add_ps(_mm512_mul_ps(ddx, ddx), _mm512_mul_ps(ddy, ddy));
                            __mmask16 m = _mm512_mask_cmp_ps_mask(cola, r2, v_uno, _CMP_LT_OQ);
                            m = _mm512_mask_cmpneq_epi32_mask(m, v_i, _mm512_set1_epi32(j));
                            if (!m) continue;
                            __m512 w = _mm512_sub_ps(v_uno, r2);
                            __m512 f = _mm512_mul_ps(_mm512_mul_ps(v_rigidez, w), w);
                            fxi = _mm512_mask_add_ps(fxi, m, fxi, _mm512_mul_ps(f, ddx));
                            fyi = _mm512_mask_add_ps(fyi, m, fyi, _mm512_mul_ps(f, ddy));
                        }
                    }
                }
                _mm512_mask_storeu_ps(fxp + base, cola, fxi);
                _mm512_mask_storeu_ps(fyp + base, cola, fyi);
            }
        }
    }
    // endregion

    void integrar_franja_avx512(int p0, int p1) {
        const __m512 v_dt = _mm512_set1_ps(DT);
        const __m512 v_g = _mm512_set1_ps(GRAVEDAD);
        const __m512 v_cero = _mm512_setzero_ps();
        const __m512 v_lado = _mm512_set1_ps(lado);
        const __m512 v_dos_lado = _mm512_set1_ps(lado + lado);
        const __m512i v_signo = _mm512_set1_epi32(static_cast<int>(0x80000000u));
        auto negar = [&](__m512 v) {
            return _mm512_castsi512_ps(_mm512_xor_si512(_mm512_castps_si512(v), v_signo));
        };
        float* xp = x.data(); float* yp = y.data();
        float* vxp = vx.data(); float* vyp = vy.data();
        const float* fxp = fx.data(); const float* fyp = fy.data();

        for (int base = p0; base < p1; base += 16) {
            int quedan = p1 - base;
            __mmask16 cola = (quedan >= 16) ? __mmask16{0xFFFFu}
                                            : static_cast<__mmask16>((1u << quedan) - 1u);
            __m512 vxi = _mm512_add_ps(_mm512_maskz_loadu_ps(cola, vxp + base),
                                       _mm512_mul_ps(_mm512_maskz_loadu_ps(cola, fxp + base), v_dt));
            __m512 vyi = _mm512_add_ps(_mm512_maskz_loadu_ps(cola, vyp + base),
                                       _mm512_mul_ps(_mm512_sub_ps(_mm512_maskz_loadu_ps(cola, fyp + base), v_g), v_dt));
            __m512 xi = _mm512_add_ps(_mm512_maskz_loadu_ps(cola, xp + base), _mm512_mul_ps(vxi, v_dt));
            __m512 yi = _mm512_add_ps(_mm512_maskz_loadu_ps(cola, yp + base), _mm512_mul_ps(vyi, v_dt));

            __mmask16 mx0 = _mm512_cmp_ps_mask(xi, v_cero, _CMP_LT_OQ);
            xi = _mm512_mask_mov_ps(xi, mx0, negar(xi));
            vxi = _mm512_mask_mov_ps(vxi, mx0, negar(vxi));
            __mmask16 mx1 = _mm512_cmp_ps_mask(xi, v_lado, _CMP_GT_OQ);
            xi = _mm512_mask_sub_ps(xi, mx1, v_dos_lado, xi);
            vxi = _mm512_mask_mov_ps(vxi, mx1, negar(vxi));

            __mmask16 my0 = _mm512_cmp_ps_mask(yi, v_cero, _CMP_LT_OQ);
            yi = _mm512_mask_mov_ps(yi, my0, negar(yi));
            vyi = _mm512_mask_mov_ps(vyi, my0, negar(vyi));
            __mmask16 my1 = _mm512_cmp_ps_mask(yi, v_lado, _CMP_GT_OQ);
            yi = _mm512_mask_sub_ps(yi, my1, v_dos_lado, yi);
            vyi = _mm512_mask_mov_ps(vyi, my1, negar(vyi));

            _mm512_mask_storeu_ps(xp + base, cola, xi);
            _mm512_mask_storeu_ps(yp + base, cola, yi);
            _mm512_mask_storeu_ps(vxp + base, cola, vxi);
            _mm512_mask_storeu_ps(vyp + base, cola, vyi);
        }
    }

    void ejecutar_pasos(int pasos) {
        if (pasos <= 0) return;
        int fase = 0;
        auto al_llegar = [&]() noexcept {
            if (fase == 0) {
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

            for (int k = 0; k < pasos; ++k) {
                std::memset(hloc, 0, static_cast<size_t>(total_celdas) * sizeof(int));
                for (int i = p0; i < p1; ++i) {
                    int c = celda_de(x[static_cast<size_t>(i)], y[static_cast<size_t>(i)]);
                    celda[static_cast<size_t>(i)] = c;
                    hloc[c]++;
                }
                barrera.arrive_and_wait();

                for (int i = p0; i < p1; ++i) {
                    size_t d = static_cast<size_t>(hloc[celda[static_cast<size_t>(i)]]++);
                    size_t si = static_cast<size_t>(i);
                    id2[d] = id[si];
                    x2[d] = x[si]; y2[d] = y[si];
                    vx2[d] = vx[si]; vy2[d] = vy[si];
                }
                barrera.arrive_and_wait();

                fuerzas_franja_avx512(p0, p1);
                barrera.arrive_and_wait();

                integrar_franja_avx512(p0, p1);
            }
        };

        std::vector<std::thread> grupo;
        grupo.reserve(static_cast<size_t>(hilos - 1));
        for (int t = 1; t < hilos; ++t) grupo.emplace_back(trabajador, t);
        trabajador(0);
        for (auto& h : grupo) h.join();
    }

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

    CajaParalelaSimd caja(cuantas, hilos);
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
