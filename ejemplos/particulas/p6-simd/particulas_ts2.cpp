// P6 (variante portable) · `std::experimental::simd` (Parallelism TS 2 en GCC 15, donde `<simd>`
// de C++26 todavía no existe). Mismo algoritmo que P6 AVX-512 sin nombrar ningún intrínseco x86,
// y exactamente la misma huella SHA-256 bit a bit que P1.
//
// Compilar: g++ -std=c++23 -O3 -march=znver4 -Wall -Wextra -Werror -ffp-contract=off particulas_ts2.cpp -o p6_ts2
#include <experimental/simd>

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>

namespace stdx = std::experimental;
using VecF = stdx::native_simd<float>;

constexpr float DENSIDAD = 4.0f;
constexpr float RIGIDEZ = 64.0f;
constexpr float GRAVEDAD = 1.0f;
constexpr float DT = 1.0f / 128.0f;

static uint32_t mulberry32(uint32_t& s) {
    uint32_t z = (s += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}
static float uniforme(uint32_t& s) { return static_cast<float>(mulberry32(s) >> 8) / 16777216.0f; }

// region: simd-portable
static void fuerzas_ts2(
    int celdas_por_lado,
    const int* inicio,
    const float* x,
    const float* y,
    float* fx,
    float* fy
) {
    constexpr int W = static_cast<int>(VecF::size());
    const VecF v_uno(1.0f);
    const VecF v_rigidez(RIGIDEZ);
    const VecF v_rampa([](int k) { return static_cast<float>(k); });
    int n = celdas_por_lado;

    for (int c = 0; c < n * n; ++c) {
        int desde = inicio[c], hasta = inicio[c + 1];
        if (desde == hasta) continue;
        int cx = c % n, cy = c / n;

        for (int base = desde; base < hasta; base += W) {
            int quedan = hasta - base;
            // Hasta 2^24 partículas, todos los índices son exactos en float.
            VecF v_i = VecF(static_cast<float>(base)) + v_rampa;
            auto cola = v_rampa < VecF(static_cast<float>(quedan));
            VecF xi(0.0f), yi(0.0f);
            if (quedan >= W) {
                xi.copy_from(x + base, stdx::element_aligned);
                yi.copy_from(y + base, stdx::element_aligned);
            } else {
                for (int k = 0; k < quedan; ++k) {
                    xi[static_cast<size_t>(k)] = x[base + k];
                    yi[static_cast<size_t>(k)] = y[base + k];
                }
            }
            VecF fxi(0.0f), fyi(0.0f);

            for (int dy = -1; dy <= 1; ++dy) {
                int vy_c = cy + dy;
                if (vy_c < 0 || vy_c >= n) continue;
                for (int dx = -1; dx <= 1; ++dx) {
                    int vx_c = cx + dx;
                    if (vx_c < 0 || vx_c >= n) continue;
                    int v = vy_c * n + vx_c;
                    for (int j = inicio[v]; j < inicio[v + 1]; ++j) {
                        VecF ddx = xi - VecF(x[j]);
                        VecF ddy = yi - VecF(y[j]);
                        VecF r2 = ddx * ddx + ddy * ddy;
                        auto m = cola && (r2 < v_uno) && (v_i != VecF(static_cast<float>(j)));
                        if (!stdx::any_of(m)) continue;
                        VecF w = v_uno - r2;
                        VecF f = (v_rigidez * w) * w;
                        stdx::where(m, fxi) += f * ddx;
                        stdx::where(m, fyi) += f * ddy;
                    }
                }
            }
            if (quedan >= W) {
                fxi.copy_to(fx + base, stdx::element_aligned);
                fyi.copy_to(fy + base, stdx::element_aligned);
            } else {
                for (int k = 0; k < quedan; ++k) {
                    fx[base + k] = fxi[static_cast<size_t>(k)];
                    fy[base + k] = fyi[static_cast<size_t>(k)];
                }
            }
        }
    }
}
// endregion

static void rebotar(float& x, float& v, float lado) {
    if (x < 0.0f) { x = -x; v = -v; }
    if (x > lado) { x = (lado + lado) - x; v = -v; }
}

int main(int argc, char** argv) {
    if (argc < 4) {
        std::fprintf(stderr, "uso: %s CUANTAS PASOS SEMILLA\n", argv[0]);
        return 2;
    }
    int cuantas = std::atoi(argv[1]);
    int pasos = std::atoi(argv[2]);
    uint32_t semilla = static_cast<uint32_t>(std::strtoul(argv[3], nullptr, 10));

    float lado = std::sqrt(static_cast<float>(cuantas) / DENSIDAD);
    int n_celdas = static_cast<int>(lado) > 0 ? static_cast<int>(lado) : 1;
    int total = n_celdas * n_celdas;
    size_t n = static_cast<size_t>(cuantas);

    std::vector<uint32_t> id(n), id2(n);
    std::vector<float> x(n), y(n), vx(n), vy(n), x2(n), y2(n), vx2(n), vy2(n), fx(n), fy(n);
    std::vector<int> celda(n), inicio(static_cast<size_t>(total + 1)), libre(static_cast<size_t>(total));

    uint32_t s = semilla;
    for (size_t i = 0; i < n; ++i) {
        id[i] = static_cast<uint32_t>(i);
        x[i] = uniforme(s) * lado;
        y[i] = uniforme(s) * lado;
        vx[i] = uniforme(s) - 0.5f;
        vy[i] = uniforme(s) - 0.5f;
    }

    for (int k = 0; k < pasos; ++k) {
        std::fill(inicio.begin(), inicio.end(), 0);
        int ultima = n_celdas - 1;
        for (size_t i = 0; i < n; ++i) {
            int cx = static_cast<int>(x[i]), cy = static_cast<int>(y[i]);
            if (cx < 0) cx = 0;
            if (cy < 0) cy = 0;
            if (cx > ultima) cx = ultima;
            if (cy > ultima) cy = ultima;
            int c = cy * n_celdas + cx;
            celda[i] = c;
            inicio[static_cast<size_t>(c + 1)]++;
        }
        for (int c = 0; c < total; ++c) inicio[static_cast<size_t>(c + 1)] += inicio[static_cast<size_t>(c)];
        std::copy(inicio.begin(), inicio.begin() + total, libre.begin());
        for (size_t i = 0; i < n; ++i) {
            size_t d = static_cast<size_t>(libre[static_cast<size_t>(celda[i])]++);
            id2[d] = id[i];
            x2[d] = x[i]; y2[d] = y[i];
            vx2[d] = vx[i]; vy2[d] = vy[i];
        }
        std::swap(id, id2);
        std::swap(x, x2); std::swap(y, y2);
        std::swap(vx, vx2); std::swap(vy, vy2);

        fuerzas_ts2(n_celdas, inicio.data(), x.data(), y.data(), fx.data(), fy.data());
        for (size_t i = 0; i < n; ++i) {
            vx[i] = vx[i] + fx[i] * DT;
            vy[i] = vy[i] + (fy[i] - GRAVEDAD) * DT;
            x[i] = x[i] + vx[i] * DT;
            y[i] = y[i] + vy[i] * DT;
            rebotar(x[i], vx[i], lado);
            rebotar(y[i], vy[i], lado);
        }
    }

    for (int i = 0; i < cuantas; ++i) celda[id[static_cast<size_t>(i)]] = i;
    for (int k = 0; k < cuantas; ++k) {
        size_t i = static_cast<size_t>(celda[static_cast<size_t>(k)]);
        uint32_t bx, by, bvx, bvy;
        std::memcpy(&bx, &x[i], 4); std::memcpy(&by, &y[i], 4);
        std::memcpy(&bvx, &vx[i], 4); std::memcpy(&bvy, &vy[i], 4);
        std::printf("%u %08x %08x %08x %08x\n", id[i], bx, by, bvx, bvy);
    }
    return 0;
}
