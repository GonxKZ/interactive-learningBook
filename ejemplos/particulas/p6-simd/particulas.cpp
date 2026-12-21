// P6 · SIMD explícito (AVX-512): procesa 16 partículas `i` de cada celda a la vez en registros
// `zmm`, mantiene `fxi` y `fyi` en registros a lo largo de las 9 celdas vecinas y usa máscaras de
// escritura `_mm512_mask_add_ps` para la cola y para apagar el carril `i == j`. Misma huella SHA-256 que P1.
//
// Compilar: g++ -std=c++23 -O3 -march=znver4 -Wall -Wextra -Werror -ffp-contract=off particulas.cpp -o p6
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

// region: avx512
static void fuerzas_avx512(
    int celdas_por_lado,
    const int* __restrict__ inicio,
    const float* __restrict__ x,
    const float* __restrict__ y,
    float* __restrict__ fx,
    float* __restrict__ fy
) {
    const __m512 v_uno = _mm512_set1_ps(1.0f);
    const __m512 v_rigidez = _mm512_set1_ps(RIGIDEZ);
    const __m512i v_ramp = _mm512_setr_epi32(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15);
    int n = celdas_por_lado;

    for (int c = 0; c < n * n; ++c) {
        int desde = inicio[c], hasta = inicio[c + 1];
        if (desde == hasta) continue;
        int cx = c % n, cy = c / n;

        for (int base = desde; base < hasta; base += 16) {
            int quedan = hasta - base;
            __mmask16 cola = (quedan >= 16) ? __mmask16{0xFFFFu}
                                            : static_cast<__mmask16>((1u << quedan) - 1u);
            __m512 xi = _mm512_maskz_loadu_ps(cola, x + base);
            __m512 yi = _mm512_maskz_loadu_ps(cola, y + base);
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
                    for (int j = inicio[v]; j < inicio[v + 1]; ++j) {
                        __m512 ddx = _mm512_sub_ps(xi, _mm512_set1_ps(x[j]));
                        __m512 ddy = _mm512_sub_ps(yi, _mm512_set1_ps(y[j]));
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
            _mm512_mask_storeu_ps(fx + base, cola, fxi);
            _mm512_mask_storeu_ps(fy + base, cola, fyi);
        }
    }
}
// endregion

static void integrar_avx512(
    int cuantas,
    float lado,
    float* __restrict__ x,
    float* __restrict__ y,
    float* __restrict__ vx,
    float* __restrict__ vy,
    const float* __restrict__ fx,
    const float* __restrict__ fy
) {
    const __m512 v_dt = _mm512_set1_ps(DT);
    const __m512 v_g = _mm512_set1_ps(GRAVEDAD);
    const __m512 v_cero = _mm512_setzero_ps();
    const __m512 v_lado = _mm512_set1_ps(lado);
    const __m512 v_dos_lado = _mm512_set1_ps(lado + lado);
    const __m512i v_signo = _mm512_set1_epi32(static_cast<int>(0x80000000u));
    auto negar = [&](__m512 v) {
        return _mm512_castsi512_ps(_mm512_xor_si512(_mm512_castps_si512(v), v_signo));
    };

    for (int base = 0; base < cuantas; base += 16) {
        int quedan = cuantas - base;
        __mmask16 cola = (quedan >= 16) ? __mmask16{0xFFFFu}
                                        : static_cast<__mmask16>((1u << quedan) - 1u);
        __m512 vxi = _mm512_add_ps(_mm512_maskz_loadu_ps(cola, vx + base),
                                   _mm512_mul_ps(_mm512_maskz_loadu_ps(cola, fx + base), v_dt));
        __m512 vyi = _mm512_add_ps(_mm512_maskz_loadu_ps(cola, vy + base),
                                   _mm512_mul_ps(_mm512_sub_ps(_mm512_maskz_loadu_ps(cola, fy + base), v_g), v_dt));
        __m512 xi = _mm512_add_ps(_mm512_maskz_loadu_ps(cola, x + base), _mm512_mul_ps(vxi, v_dt));
        __m512 yi = _mm512_add_ps(_mm512_maskz_loadu_ps(cola, y + base), _mm512_mul_ps(vyi, v_dt));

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

        _mm512_mask_storeu_ps(x + base, cola, xi);
        _mm512_mask_storeu_ps(y + base, cola, yi);
        _mm512_mask_storeu_ps(vx + base, cola, vxi);
        _mm512_mask_storeu_ps(vy + base, cola, vyi);
    }
}

struct Caja {
    int cuantas;
    float lado;
    int celdas_por_lado;
    ArrayAlineado<uint32_t> id, id2;
    ArrayAlineado<float> x, y, vx, vy, x2, y2, vx2, vy2;
    ArrayAlineado<int> celda;
    ArrayAlineado<float> fx, fy;
    std::vector<int> inicio, libre;

    explicit Caja(int n)
        : cuantas(n),
          lado(std::sqrt(static_cast<float>(n) / DENSIDAD)),
          celdas_por_lado(static_cast<int>(lado) > 0 ? static_cast<int>(lado) : 1),
          id(static_cast<size_t>(n)), id2(static_cast<size_t>(n)),
          x(static_cast<size_t>(n)), y(static_cast<size_t>(n)),
          vx(static_cast<size_t>(n)), vy(static_cast<size_t>(n)),
          x2(static_cast<size_t>(n)), y2(static_cast<size_t>(n)),
          vx2(static_cast<size_t>(n)), vy2(static_cast<size_t>(n)),
          celda(static_cast<size_t>(n)),
          fx(static_cast<size_t>(n)), fy(static_cast<size_t>(n)),
          inicio(static_cast<size_t>(celdas_por_lado * celdas_por_lado + 1)),
          libre(static_cast<size_t>(celdas_por_lado * celdas_por_lado)) {}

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

    void ordenar_por_celdas() {
        int total = celdas_por_lado * celdas_por_lado;
        std::fill(inicio.begin(), inicio.end(), 0);
        for (size_t i = 0; i < static_cast<size_t>(cuantas); ++i) {
            int c = celda_de(x[i], y[i]);
            celda[i] = c;
            inicio[static_cast<size_t>(c + 1)]++;
        }
        for (int c = 0; c < total; ++c) inicio[static_cast<size_t>(c + 1)] += inicio[static_cast<size_t>(c)];
        std::copy(inicio.begin(), inicio.begin() + total, libre.begin());
        for (size_t i = 0; i < static_cast<size_t>(cuantas); ++i) {
            size_t d = static_cast<size_t>(libre[static_cast<size_t>(celda[i])]++);
            id2[d] = id[i];
            x2[d] = x[i]; y2[d] = y[i];
            vx2[d] = vx[i]; vy2[d] = vy[i];
        }
        std::swap(id, id2);
        std::swap(x, x2); std::swap(y, y2);
        std::swap(vx, vx2); std::swap(vy, vy2);
    }

    void avanzar() {
        ordenar_por_celdas();
        fuerzas_avx512(celdas_por_lado, inicio.data(), x.data(), y.data(), fx.data(), fy.data());
        integrar_avx512(cuantas, lado, x.data(), y.data(), vx.data(), vy.data(), fx.data(), fy.data());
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
