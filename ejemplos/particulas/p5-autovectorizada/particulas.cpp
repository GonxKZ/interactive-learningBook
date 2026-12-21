// P5 · Autovectorizada: parte de P4 (SoA sin saltos), añade `__restrict__` e invierte el bucle
// de vecinas para que el bucle interior recorra las partículas `i` de una celda en memoria contigua
// difundiendo cada vecina `j`. Cada `i` acumula sus `j` en exactamente el mismo orden que P1, así
// que `-O3 -march=znver4 -ffp-contract=off` vectoriza sin cambiar un solo bit.
//
// Compilar: g++ -std=c++23 -O3 -march=znver4 -Wall -Wextra -Werror -ffp-contract=off -fopt-info-vec-optimized particulas.cpp -o p5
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

// region: autovectorizada
static void fuerzas_vectorizables(
    int celdas_por_lado,
    const int* __restrict__ inicio,
    const float* __restrict__ x,
    const float* __restrict__ y,
    float* __restrict__ fx,
    float* __restrict__ fy
) {
    int n = celdas_por_lado;
    for (int c = 0; c < n * n; ++c) {
        int desde = inicio[c], hasta = inicio[c + 1];
        if (desde == hasta) continue;
        for (int i = desde; i < hasta; ++i) {
            fx[i] = 0.0f;
            fy[i] = 0.0f;
        }
        int cx = c % n, cy = c / n;
        for (int dy = -1; dy <= 1; ++dy) {
            int vy_c = cy + dy;
            if (vy_c < 0 || vy_c >= n) continue;
            for (int dx = -1; dx <= 1; ++dx) {
                int vx_c = cx + dx;
                if (vx_c < 0 || vx_c >= n) continue;
                int v = vy_c * n + vx_c;
                for (int j = inicio[v]; j < inicio[v + 1]; ++j) {
                    float bx = x[j], by = y[j];
                    for (int i = desde; i < hasta; ++i) {
                        float ddx = x[i] - bx;
                        float ddy = y[i] - by;
                        float r2 = ddx * ddx + ddy * ddy;
                        bool activo = (r2 < 1.0f) & (i != j);
                        float w = 1.0f - r2;
                        float f = RIGIDEZ * w * w;
                        float nfx = fx[i] + f * ddx;
                        float nfy = fy[i] + f * ddy;
                        fx[i] = activo ? nfx : fx[i];
                        fy[i] = activo ? nfy : fy[i];
                    }
                }
            }
        }
    }
}

static void integrar_vectorizable(
    int cuantas,
    float lado,
    float* __restrict__ x,
    float* __restrict__ y,
    float* __restrict__ vx,
    float* __restrict__ vy,
    const float* __restrict__ fx,
    const float* __restrict__ fy
) {
    float dos_lado = lado + lado;
    for (int i = 0; i < cuantas; ++i) {
        float vxi = vx[i] + fx[i] * DT;
        float vyi = vy[i] + (fy[i] - GRAVEDAD) * DT;
        float xi = x[i] + vxi * DT;
        float yi = y[i] + vyi * DT;
        bool ix0 = xi < 0.0f;
        xi = ix0 ? -xi : xi;
        vxi = ix0 ? -vxi : vxi;
        bool ix1 = xi > lado;
        xi = ix1 ? dos_lado - xi : xi;
        vxi = ix1 ? -vxi : vxi;
        bool iy0 = yi < 0.0f;
        yi = iy0 ? -yi : yi;
        vyi = iy0 ? -vyi : vyi;
        bool iy1 = yi > lado;
        yi = iy1 ? dos_lado - yi : yi;
        vyi = iy1 ? -vyi : vyi;
        x[i] = xi; y[i] = yi;
        vx[i] = vxi; vy[i] = vyi;
    }
}
// endregion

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
        fuerzas_vectorizables(celdas_por_lado, inicio.data(), x.data(), y.data(), fx.data(), fy.data());
        integrar_vectorizable(cuantas, lado, x.data(), y.data(), vx.data(), vy.data(), fx.data(), fy.data());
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
