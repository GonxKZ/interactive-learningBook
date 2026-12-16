// P0 · Ingenua: AoS en `std::vector<Particula>` (64 B por partícula con campos fríos) y todos los
// pares O(N²). Es el oráculo para N pequeño: P1 debe ver exactamente los mismos pares y coincidir
// dentro de la cota de error de la suma γ_n · Σ|f_ij|.
//
// Compilar: g++ -std=c++23 -O2 -Wall -Wextra -Werror -ffp-contract=off particulas.cpp -o p0
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>

constexpr float DENSIDAD = 4.0f;
constexpr float RIGIDEZ = 64.0f;
constexpr float GRAVEDAD = 1.0f;
constexpr float DT = 1.0f / 128.0f;

// region: estructura
struct Particula {
    uint32_t id;
    float x, y, vx, vy;
    uint32_t color, edad;   // campos fríos: el dibujo los lee, el paso físico no
    uint32_t relleno[9];    // completa exactamente 64 bytes (una línea de caché en Zen 4)
};
static_assert(sizeof(Particula) == 64);
// endregion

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
    std::vector<Particula> p;
    std::vector<float> fx, fy;

    explicit Caja(int n)
        : cuantas(n),
          lado(std::sqrt(static_cast<float>(n) / DENSIDAD)),
          p(static_cast<size_t>(n)),
          fx(static_cast<size_t>(n)),
          fy(static_cast<size_t>(n)) {}

    void llenar(uint32_t semilla) {
        uint32_t s = semilla;
        for (int i = 0; i < cuantas; ++i) {
            auto& q = p[static_cast<size_t>(i)];
            q.id = static_cast<uint32_t>(i);
            q.x = uniforme(s) * lado;
            q.y = uniforme(s) * lado;
            q.vx = uniforme(s) - 0.5f;
            q.vy = uniforme(s) - 0.5f;
            q.color = q.id * 2654435761u;
            q.edad = 0u;
        }
    }

    // region: paso
    void avanzar() {
        for (int i = 0; i < cuantas; ++i) {
            float fxi = 0.0f, fyi = 0.0f;
            const auto& a = p[static_cast<size_t>(i)];
            for (int j = 0; j < cuantas; ++j) {
                if (j == i) continue;
                const auto& b = p[static_cast<size_t>(j)];
                float dx = a.x - b.x, dy = a.y - b.y;
                float r2 = dx * dx + dy * dy;
                if (r2 < 1.0f) {
                    float w = 1.0f - r2;
                    float f = RIGIDEZ * w * w;
                    fxi = fxi + f * dx;
                    fyi = fyi + f * dy;
                }
            }
            fx[static_cast<size_t>(i)] = fxi;
            fy[static_cast<size_t>(i)] = fyi;
        }
        for (int i = 0; i < cuantas; ++i) {
            auto& q = p[static_cast<size_t>(i)];
            q.vx = q.vx + fx[static_cast<size_t>(i)] * DT;
            q.vy = q.vy + (fy[static_cast<size_t>(i)] - GRAVEDAD) * DT;
            q.x = q.x + q.vx * DT;
            q.y = q.y + q.vy * DT;
            rebotar(q.x, q.vx, lado);
            rebotar(q.y, q.vy, lado);
        }
    }
    // endregion

    void volcar() const {
        for (int i = 0; i < cuantas; ++i) {
            const auto& q = p[static_cast<size_t>(i)];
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
    caja.avanzar();  // calienta las páginas antes de medir
    for (int r = 0; r < reps; ++r) {
        caja.llenar(semilla);
        auto t0 = std::chrono::steady_clock::now();
        for (int k = 0; k < pasos; ++k) caja.avanzar();
        double ns = std::chrono::duration<double, std::nano>(std::chrono::steady_clock::now() - t0).count();
        std::printf("%.3f\n", ns / (static_cast<double>(cuantas) * pasos));
    }
    return 0;
}
