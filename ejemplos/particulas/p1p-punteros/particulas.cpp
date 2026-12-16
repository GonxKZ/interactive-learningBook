// P1′ · Desvío de punteros: mismo algoritmo que P1, pero cada partícula vive en un bloque propio
// del montón (`std::unique_ptr<Particula>`) asignado en orden permutado para medir la persecución
// de punteros. Debe dar exactamente la misma huella SHA-256 que P1.
//
// Compilar: g++ -std=c++23 -O2 -Wall -Wextra -Werror -ffp-contract=off particulas.cpp -o p1p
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

struct Particula {
    uint32_t id;
    float x, y, vx, vy;
    uint32_t color, edad;
    uint32_t relleno[9];
};
static_assert(sizeof(Particula) == 64);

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
    // region: punteros
    std::vector<std::unique_ptr<Particula>> p, otra;
    // endregion
    std::vector<int> celda, inicio, libre;
    std::vector<float> fx, fy;

    explicit Caja(int n)
        : cuantas(n),
          lado(std::sqrt(static_cast<float>(n) / DENSIDAD)),
          celdas_por_lado(static_cast<int>(lado) > 0 ? static_cast<int>(lado) : 1),
          p(static_cast<size_t>(n)),
          otra(static_cast<size_t>(n)),
          celda(static_cast<size_t>(n)),
          inicio(static_cast<size_t>(celdas_por_lado * celdas_por_lado + 1)),
          libre(static_cast<size_t>(celdas_por_lado * celdas_por_lado)),
          fx(static_cast<size_t>(n)),
          fy(static_cast<size_t>(n)) {
        // Asigna los nodos en un orden barajado para dispersar sus direcciones en el montón.
        std::vector<int> orden(static_cast<size_t>(n));
        for (int i = 0; i < n; ++i) orden[static_cast<size_t>(i)] = i;
        uint32_t mezcla = 99991u;
        for (int i = n - 1; i > 0; --i) {
            int j = static_cast<int>(mulberry32(mezcla) % static_cast<uint32_t>(i + 1));
            std::swap(orden[static_cast<size_t>(i)], orden[static_cast<size_t>(j)]);
        }
        for (int idx : orden) p[static_cast<size_t>(idx)] = std::make_unique<Particula>();
    }

    void llenar(uint32_t semilla) {
        uint32_t s = semilla;
        for (int i = 0; i < cuantas; ++i) {
            auto& q = *p[static_cast<size_t>(i)];
            q.id = static_cast<uint32_t>(i);
            q.x = uniforme(s) * lado;
            q.y = uniforme(s) * lado;
            q.vx = uniforme(s) - 0.5f;
            q.vy = uniforme(s) - 0.5f;
            q.color = q.id * 2654435761u;
            q.edad = 0u;
        }
    }

    int celda_de(float x, float y) const {
        int ultima = celdas_por_lado - 1;
        int cx = static_cast<int>(x), cy = static_cast<int>(y);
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
            int c = celda_de(p[static_cast<size_t>(i)]->x, p[static_cast<size_t>(i)]->y);
            celda[static_cast<size_t>(i)] = c;
            inicio[static_cast<size_t>(c + 1)]++;
        }
        for (int c = 0; c < total; ++c) inicio[static_cast<size_t>(c + 1)] += inicio[static_cast<size_t>(c)];
        std::copy(inicio.begin(), inicio.begin() + total, libre.begin());
        for (int i = 0; i < cuantas; ++i) {
            otra[static_cast<size_t>(libre[static_cast<size_t>(celda[static_cast<size_t>(i)])]++)] =
                std::move(p[static_cast<size_t>(i)]);
        }
        std::swap(p, otra);
    }

    void calcular_fuerzas() {
        int n = celdas_por_lado;
        for (int c = 0; c < n * n; ++c) {
            int cx = c % n, cy = c / n;
            for (int i = inicio[static_cast<size_t>(c)]; i < inicio[static_cast<size_t>(c + 1)]; ++i) {
                float fxi = 0.0f, fyi = 0.0f;
                const auto& a = *p[static_cast<size_t>(i)];
                for (int dy = -1; dy <= 1; ++dy) {
                    for (int dx = -1; dx <= 1; ++dx) {
                        int vx = cx + dx, vy = cy + dy;
                        if (vx < 0 || vy < 0 || vx >= n || vy >= n) continue;
                        int v = vy * n + vx;
                        for (int j = inicio[static_cast<size_t>(v)]; j < inicio[static_cast<size_t>(v + 1)]; ++j) {
                            if (j == i) continue;
                            const auto& b = *p[static_cast<size_t>(j)];
                            float ddx = a.x - b.x, ddy = a.y - b.y;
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
        }
    }

    void integrar() {
        for (int i = 0; i < cuantas; ++i) {
            auto& q = *p[static_cast<size_t>(i)];
            q.vx = q.vx + fx[static_cast<size_t>(i)] * DT;
            q.vy = q.vy + (fy[static_cast<size_t>(i)] - GRAVEDAD) * DT;
            q.x = q.x + q.vx * DT;
            q.y = q.y + q.vy * DT;
            rebotar(q.x, q.vx, lado);
            rebotar(q.y, q.vy, lado);
        }
    }

    void avanzar() {
        ordenar_por_celdas();
        calcular_fuerzas();
        integrar();
    }

    void volcar() {
        for (int i = 0; i < cuantas; ++i) celda[p[static_cast<size_t>(i)]->id] = i;
        for (int id = 0; id < cuantas; ++id) {
            const auto& q = *p[static_cast<size_t>(celda[static_cast<size_t>(id)])];
            uint32_t bx, by, bvx, bvy;
            std::memcpy(&bx, &q.x, 4); std::memcpy(&by, &q.y, 4);
            std::memcpy(&bvx, &q.vx, 4); std::memcpy(&bvy, &q.vy, 4);
            std::printf("%u %08x %08x %08x %08x\n", q.id, bx, by, bvx, bvy);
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
