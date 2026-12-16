// Comprueba que las clases de `clases_lab10.hpp` dan exactamente los mismos bits y SHA-256
// que `src/domain/particulas/clases.ts` (chispa, humo, metralla y brasa, con o sin fuerzas).
//
// Compilar: g++ -std=c++23 -O2 -Wall -Wextra -Werror -ffp-contract=off verificar.cpp -o verificar
// Usar:     ./verificar CUANTAS PASOS SEMILLA NUM_CLASES [CON_FUERZAS=0|1]
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>

#include "clases_lab10.hpp"

using namespace particulas_lab10;

struct Particula {
    uint32_t id;
    float x, y, vx, vy, brillo;
    Clase clase;
    DatosFrios frio;
};

static int celda_de(float x, float y, int n) {
    int ultima = n - 1;
    int cx = static_cast<int>(x), cy = static_cast<int>(y);
    if (cx < 0) cx = 0;
    if (cy < 0) cy = 0;
    if (cx > ultima) cx = ultima;
    if (cy > ultima) cy = ultima;
    return cy * n + cx;
}

int main(int argc, char** argv) {
    int cuantas = argc > 1 ? std::atoi(argv[1]) : 36;
    int pasos = argc > 2 ? std::atoi(argv[2]) : 20;
    uint32_t semilla = argc > 3 ? static_cast<uint32_t>(std::strtoul(argv[3], nullptr, 10)) : 2026u;
    int num_clases = argc > 4 ? std::atoi(argv[4]) : 4;
    int con_fuerzas = argc > 5 ? std::atoi(argv[5]) : 0;

    float lado = lado_de_caja(cuantas);
    int n_celdas = static_cast<int>(lado) > 0 ? static_cast<int>(lado) : 1;
    int total_celdas = n_celdas * n_celdas;

    std::vector<Particula> p(static_cast<size_t>(cuantas)), otra(static_cast<size_t>(cuantas));
    std::vector<int> celda(static_cast<size_t>(cuantas));
    std::vector<int> inicio(static_cast<size_t>(total_celdas + 1)), libre(static_cast<size_t>(total_celdas));
    std::vector<float> fx(static_cast<size_t>(cuantas), 0.0f), fy(static_cast<size_t>(cuantas), 0.0f);

    uint32_t estado = semilla;
    for (int i = 0; i < cuantas; ++i) {
        auto& q = p[static_cast<size_t>(i)];
        q.id = static_cast<uint32_t>(i);
        q.x = uniforme(estado) * lado;
        q.y = uniforme(estado) * lado;
        q.vx = uniforme(estado) - 0.5f;
        q.vy = uniforme(estado) - 0.5f;
        q.brillo = 1.0f;
        q.clase = static_cast<Clase>(i % num_clases);
        q.frio = {q.id * 2654435761u, 0u, {}};
    }

    for (int k = 0; k < pasos; ++k) {
        if (con_fuerzas) {
            std::fill(inicio.begin(), inicio.end(), 0);
            for (int i = 0; i < cuantas; ++i) {
                celda[static_cast<size_t>(i)] = celda_de(p[static_cast<size_t>(i)].x, p[static_cast<size_t>(i)].y, n_celdas);
                inicio[static_cast<size_t>(celda[static_cast<size_t>(i)] + 1)]++;
            }
            for (int c = 0; c < total_celdas; ++c) inicio[static_cast<size_t>(c + 1)] += inicio[static_cast<size_t>(c)];
            std::copy(inicio.begin(), inicio.begin() + total_celdas, libre.begin());
            for (int i = 0; i < cuantas; ++i) {
                otra[static_cast<size_t>(libre[static_cast<size_t>(celda[static_cast<size_t>(i)])]++)] = p[static_cast<size_t>(i)];
            }
            std::swap(p, otra);

            for (int c = 0; c < total_celdas; ++c) {
                int cx = c % n_celdas, cy = c / n_celdas;
                for (int i = inicio[static_cast<size_t>(c)]; i < inicio[static_cast<size_t>(c + 1)]; ++i) {
                    float fxi = 0.0f, fyi = 0.0f;
                    const auto& a = p[static_cast<size_t>(i)];
                    for (int dy = -1; dy <= 1; ++dy) {
                        for (int dx = -1; dx <= 1; ++dx) {
                            int vx = cx + dx, vy = cy + dy;
                            if (vx < 0 || vy < 0 || vx >= n_celdas || vy >= n_celdas) continue;
                            int v = vy * n_celdas + vx;
                            for (int j = inicio[static_cast<size_t>(v)]; j < inicio[static_cast<size_t>(v + 1)]; ++j) {
                                if (j == i) continue;
                                const auto& b = p[static_cast<size_t>(j)];
                                float ddx = a.x - b.x, ddy = a.y - b.y;
                                float r2 = ddx * ddx + ddy * ddy;
                                if (r2 < 1.0f) {
                                    float w = 1.0f - r2;
                                    float f = (RIGIDEZ * w) * w;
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
        for (int i = 0; i < cuantas; ++i) {
            auto& q = p[static_cast<size_t>(i)];
            integrar_con_clase(
                q.x, q.y, q.vx, q.vy, q.brillo,
                con_fuerzas ? fx[static_cast<size_t>(i)] : 0.0f,
                con_fuerzas ? fy[static_cast<size_t>(i)] : 0.0f,
                lado, regla_de(q.clase)
            );
        }
    }

    std::vector<int> por_id(static_cast<size_t>(cuantas));
    for (int i = 0; i < cuantas; ++i) por_id[p[static_cast<size_t>(i)].id] = i;
    for (int id = 0; id < cuantas; ++id) {
        const auto& q = p[static_cast<size_t>(por_id[static_cast<size_t>(id)])];
        volcar_linea(q.id, q.x, q.y, q.vx, q.vy);
    }
    return 0;
}
