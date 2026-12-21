// P10 · Desvío de la tercera ley de Newton: calcula cada par `(i, j)` con `j > i` una sola vez y
// suma `+f` a `i` y `-f` a `j`. Reduce a la mitad las evaluaciones de fuerza, pero cambia el orden
// de las sumas (se compara con tolerancia γ_n · Σ|f_ij| frente a P1) y dificulta la vectorización
// limpia porque escribe en posiciones dispersas `fx[j]`, `fy[j]`.
//
// Compilar: g++ -std=c++23 -O2 -Wall -Wextra -Werror -ffp-contract=off particulas.cpp -o p10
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

    // region: tercera-ley
    void calcular_fuerzas() {
        std::memset(fx.data(), 0, static_cast<size_t>(cuantas) * sizeof(float));
        std::memset(fy.data(), 0, static_cast<size_t>(cuantas) * sizeof(float));
        int n = celdas_por_lado;
        // Medio bloque de 5 celdas hacia delante: cada par de celdas vecinas se visita una sola vez.
        constexpr int desp[5][2] = {{0, 0}, {1, 0}, {-1, 1}, {0, 1}, {1, 1}};
        for (int c = 0; c < n * n; ++c) {
            int cx = c % n, cy = c / n;
            for (int i = inicio[static_cast<size_t>(c)]; i < inicio[static_cast<size_t>(c + 1)]; ++i) {
                float xi = x[static_cast<size_t>(i)], yi = y[static_cast<size_t>(i)];
                float fxi = fx[static_cast<size_t>(i)], fyi = fy[static_cast<size_t>(i)];
                for (const auto& d : desp) {
                    int vx_c = cx + d[0], vy_c = cy + d[1];
                    if (vx_c < 0 || vy_c < 0 || vx_c >= n || vy_c >= n) continue;
                    int v = vy_c * n + vx_c;
                    int j0 = (v == c) ? (i + 1) : inicio[static_cast<size_t>(v)];
                    for (int j = j0; j < inicio[static_cast<size_t>(v + 1)]; ++j) {
                        float ddx = xi - x[static_cast<size_t>(j)];
                        float ddy = yi - y[static_cast<size_t>(j)];
                        float r2 = ddx * ddx + ddy * ddy;
                        if (r2 < 1.0f) {
                            float w = 1.0f - r2;
                            float f = RIGIDEZ * w * w;
                            float dfx = f * ddx;
                            float dfy = f * ddy;
                            fxi = fxi + dfx;
                            fyi = fyi + dfy;
                            fx[static_cast<size_t>(j)] = fx[static_cast<size_t>(j)] - dfx;
                            fy[static_cast<size_t>(j)] = fy[static_cast<size_t>(j)] - dfy;
                        }
                    }
                }
                fx[static_cast<size_t>(i)] = fxi;
                fy[static_cast<size_t>(i)] = fyi;
            }
        }
    }
    // endregion

    void integrar() {
        for (size_t i = 0; i < static_cast<size_t>(cuantas); ++i) {
            vx[i] = vx[i] + fx[i] * DT;
            vy[i] = vy[i] + (fy[i] - GRAVEDAD) * DT;
            x[i] = x[i] + vx[i] * DT;
            y[i] = y[i] + vy[i] * DT;
            rebotar(x[i], vx[i], lado);
            rebotar(y[i], vy[i], lado);
        }
    }

    void avanzar() {
        ordenar_por_celdas();
        calcular_fuerzas();
        integrar();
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
