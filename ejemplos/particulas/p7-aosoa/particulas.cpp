// P7 · AoSoA en bloques de 16 partículas: cada `Bloque16` agrupa los campos de 16 partículas en
// líneas de 64 B (un registro `zmm` por campo y bloque). Las cargas de integración y de fuerzas
// van siempre alineadas a 64 B (`_mm512_load_ps`). Misma huella SHA-256 bit a bit que P1.
//
// Compilar: g++ -std=c++23 -O3 -march=znver4 -Wall -Wextra -Werror -ffp-contract=off particulas.cpp -o p7
#include <immintrin.h>

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <memory>
#include <vector>

constexpr float DENSIDAD = 4.0f;
constexpr float RIGIDEZ = 64.0f;
constexpr float GRAVEDAD = 1.0f;
constexpr float DT = 1.0f / 128.0f;

// region: aosoa
struct alignas(64) Bloque16 {
    float x[16];
    float y[16];
    float vx[16];
    float vy[16];
    uint32_t id[16];
};
struct alignas(64) Fuerza16 {
    float fx[16];
    float fy[16];
};
static_assert(alignof(Bloque16) == 64 && sizeof(Bloque16) == 320);
// endregion

template <typename T>
struct ArrayAlineado {
    struct Liberar { void operator()(T* ptr) const noexcept { std::free(ptr); } };
    std::unique_ptr<T[], Liberar> datos;
    explicit ArrayAlineado(size_t n = 0) {
        if (n == 0) return;
        size_t bytes = ((n * sizeof(T) + 63u) / 64u) * 64u;
        datos.reset(static_cast<T*>(std::aligned_alloc(64, bytes)));
        std::memset(datos.get(), 0, bytes);
    }
    T& operator[](size_t i) noexcept { return datos[i]; }
    const T& operator[](size_t i) const noexcept { return datos[i]; }
};

static uint32_t mulberry32(uint32_t& s) {
    uint32_t z = (s += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}
static float uniforme(uint32_t& s) { return static_cast<float>(mulberry32(s) >> 8) / 16777216.0f; }

struct Caja {
    int cuantas;
    int num_bloques;
    float lado;
    int celdas_por_lado;
    ArrayAlineado<Bloque16> b, b2;
    ArrayAlineado<Fuerza16> f;
    std::vector<int> celda, inicio, libre;

    explicit Caja(int n)
        : cuantas(n),
          num_bloques((n + 15) / 16),
          lado(std::sqrt(static_cast<float>(n) / DENSIDAD)),
          celdas_por_lado(static_cast<int>(lado) > 0 ? static_cast<int>(lado) : 1),
          b(static_cast<size_t>(num_bloques)),
          b2(static_cast<size_t>(num_bloques)),
          f(static_cast<size_t>(num_bloques)),
          celda(static_cast<size_t>(n)),
          inicio(static_cast<size_t>(celdas_por_lado * celdas_por_lado + 1)),
          libre(static_cast<size_t>(celdas_por_lado * celdas_por_lado)) {}

    void llenar(uint32_t semilla) {
        uint32_t s = semilla;
        for (int i = 0; i < cuantas; ++i) {
            size_t bk = static_cast<size_t>(i >> 4);
            int k = i & 15;
            b[bk].id[k] = static_cast<uint32_t>(i);
            b[bk].x[k] = uniforme(s) * lado;
            b[bk].y[k] = uniforme(s) * lado;
            b[bk].vx[k] = uniforme(s) - 0.5f;
            b[bk].vy[k] = uniforme(s) - 0.5f;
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

    void ordenar_por_celdas() {
        int total = celdas_por_lado * celdas_por_lado;
        std::fill(inicio.begin(), inicio.end(), 0);
        for (int i = 0; i < cuantas; ++i) {
            const auto& bk = b[static_cast<size_t>(i >> 4)];
            int c = celda_de(bk.x[i & 15], bk.y[i & 15]);
            celda[static_cast<size_t>(i)] = c;
            inicio[static_cast<size_t>(c + 1)]++;
        }
        for (int c = 0; c < total; ++c) inicio[static_cast<size_t>(c + 1)] += inicio[static_cast<size_t>(c)];
        std::copy(inicio.begin(), inicio.begin() + total, libre.begin());
        for (int i = 0; i < cuantas; ++i) {
            int d = libre[static_cast<size_t>(celda[static_cast<size_t>(i)])]++;
            const auto& src = b[static_cast<size_t>(i >> 4)];
            auto& dst = b2[static_cast<size_t>(d >> 4)];
            int si = i & 15, di = d & 15;
            dst.id[di] = src.id[si];
            dst.x[di] = src.x[si]; dst.y[di] = src.y[si];
            dst.vx[di] = src.vx[si]; dst.vy[di] = src.vy[si];
        }
        std::swap(b, b2);
    }

    // region: fuerzas-aosoa
    void calcular_fuerzas() {
        const __m512 v_uno = _mm512_set1_ps(1.0f);
        const __m512 v_rigidez = _mm512_set1_ps(RIGIDEZ);
        const __m512i v_ramp = _mm512_setr_epi32(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15);
        int n = celdas_por_lado;

        for (int c = 0; c < n * n; ++c) {
            int desde = inicio[static_cast<size_t>(c)];
            int hasta = inicio[static_cast<size_t>(c + 1)];
            if (desde == hasta) continue;
            int cx = c % n, cy = c / n;

            int bk_ini = desde >> 4;
            int bk_fin = (hasta - 1) >> 4;
            for (int bk = bk_ini; bk <= bk_fin; ++bk) {
                int base = bk << 4;
                int lo = std::max(desde, base) - base;
                int hi = std::min(hasta, base + 16) - base;
                uint32_t m_hi = (hi == 16) ? 0xFFFFu : ((1u << hi) - 1u);
                uint32_t m_lo = (1u << lo) - 1u;
                __mmask16 activos = static_cast<__mmask16>(m_hi ^ m_lo);

                __m512 xi = _mm512_load_ps(b[static_cast<size_t>(bk)].x);
                __m512 yi = _mm512_load_ps(b[static_cast<size_t>(bk)].y);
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
                            const auto& bj = b[static_cast<size_t>(j >> 4)];
                            __m512 ddx = _mm512_sub_ps(xi, _mm512_set1_ps(bj.x[j & 15]));
                            __m512 ddy = _mm512_sub_ps(yi, _mm512_set1_ps(bj.y[j & 15]));
                            __m512 r2 = _mm512_add_ps(_mm512_mul_ps(ddx, ddx), _mm512_mul_ps(ddy, ddy));
                            __mmask16 m = _mm512_mask_cmp_ps_mask(activos, r2, v_uno, _CMP_LT_OQ);
                            m = _mm512_mask_cmpneq_epi32_mask(m, v_i, _mm512_set1_epi32(j));
                            if (!m) continue;
                            __m512 w = _mm512_sub_ps(v_uno, r2);
                            __m512 fv = _mm512_mul_ps(_mm512_mul_ps(v_rigidez, w), w);
                            fxi = _mm512_mask_add_ps(fxi, m, fxi, _mm512_mul_ps(fv, ddx));
                            fyi = _mm512_mask_add_ps(fyi, m, fyi, _mm512_mul_ps(fv, ddy));
                        }
                    }
                }
                _mm512_mask_store_ps(f[static_cast<size_t>(bk)].fx, activos, fxi);
                _mm512_mask_store_ps(f[static_cast<size_t>(bk)].fy, activos, fyi);
            }
        }
    }
    // endregion

    void integrar() {
        const __m512 v_dt = _mm512_set1_ps(DT);
        const __m512 v_g = _mm512_set1_ps(GRAVEDAD);
        const __m512 v_cero = _mm512_setzero_ps();
        const __m512 v_lado = _mm512_set1_ps(lado);
        const __m512 v_dos_lado = _mm512_set1_ps(lado + lado);
        const __m512i v_signo = _mm512_set1_epi32(static_cast<int>(0x80000000u));
        auto negar = [&](__m512 v) {
            return _mm512_castsi512_ps(_mm512_xor_si512(_mm512_castps_si512(v), v_signo));
        };

        for (int bk = 0; bk < num_bloques; ++bk) {
            auto& bl = b[static_cast<size_t>(bk)];
            const auto& fl = f[static_cast<size_t>(bk)];
            __m512 vxi = _mm512_add_ps(_mm512_load_ps(bl.vx), _mm512_mul_ps(_mm512_load_ps(fl.fx), v_dt));
            __m512 vyi = _mm512_add_ps(_mm512_load_ps(bl.vy),
                                       _mm512_mul_ps(_mm512_sub_ps(_mm512_load_ps(fl.fy), v_g), v_dt));
            __m512 xi = _mm512_add_ps(_mm512_load_ps(bl.x), _mm512_mul_ps(vxi, v_dt));
            __m512 yi = _mm512_add_ps(_mm512_load_ps(bl.y), _mm512_mul_ps(vyi, v_dt));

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

            _mm512_store_ps(bl.x, xi);
            _mm512_store_ps(bl.y, yi);
            _mm512_store_ps(bl.vx, vxi);
            _mm512_store_ps(bl.vy, vyi);
        }
    }

    void avanzar() {
        ordenar_por_celdas();
        calcular_fuerzas();
        integrar();
    }

    void volcar() {
        for (int i = 0; i < cuantas; ++i) celda[b[static_cast<size_t>(i >> 4)].id[i & 15]] = i;
        for (int k = 0; k < cuantas; ++k) {
            int i = celda[static_cast<size_t>(k)];
            const auto& bk = b[static_cast<size_t>(i >> 4)];
            int lane = i & 15;
            uint32_t bx, by, bvx, bvy;
            std::memcpy(&bx, &bk.x[lane], 4); std::memcpy(&by, &bk.y[lane], 4);
            std::memcpy(&bvx, &bk.vx[lane], 4); std::memcpy(&bvy, &bk.vy[lane], 4);
            std::printf("%u %08x %08x %08x %08x\n", bk.id[lane], bx, by, bvx, bvy);
        }
    }
};

int main(int argc, char** argv) {
    if (argc < 4) {
        std::fprintf(stderr, "uso: %s CUANTAS PASOS SEMILLA [--medir REPS]\n", argv[0]);
        return 2;
    }
    int cuantas = std::atoi(argv[1]);
    int pasos = std::atoi(argv[2]);
    uint32_t semilla = static_cast<uint32_t>(std::strtoul(argv[3], nullptr, 10));
    bool medir = argc >= 5 && std::strcmp(argv[4], "--medir") == 0;
    int reps = medir && argc >= 6 ? std::atoi(argv[5]) : 5;

    Caja caja(cuantas);
    if (!medir) {
        caja.llenar(semilla);
        for (int k = 0; k < pasos; ++k) caja.avanzar();
        caja.volcar();
        return 0;
    }
    caja.llenar(semilla);
    caja.avanzar();
    for (int r = 0; r < reps; ++r) {
        caja.llenar(semilla);
        auto t0 = std::chrono::steady_clock::now();
        for (int k = 0; k < pasos; ++k) caja.avanzar();
        double ns = std::chrono::duration<double, std::nano>(std::chrono::steady_clock::now() - t0).count();
        std::printf("%.3f\n", ns / (static_cast<double>(cuantas) * pasos));
    }
    return 0;
}
