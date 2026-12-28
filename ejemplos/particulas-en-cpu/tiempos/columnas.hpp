// Un array por campo, como en P3. Lo usan las versiones P5, P6, P8 y P9.
#pragma once

#include "comun.hpp"

struct Particulas {
    Columna<std::uint32_t> id;
    Columna<float> x, y, vx, vy;

    explicit Particulas(const std::vector<Movil>& todas) {
        for (const auto& [de, px, py, pvx, pvy] : todas) {
            id.push_back(de);
            x.push_back(px);
            y.push_back(py);
            vx.push_back(pvx);
            vy.push_back(pvy);
        }
    }

    int cuantas() const { return static_cast<int>(id.size()); }

    // Copia la partícula i de otra colección en el sitio s de esta.
    void poner(int s, const Particulas& otra, int i) {
        id[s] = otra.id[i];
        x[s] = otra.x[i];
        y[s] = otra.y[i];
        vx[s] = otra.vx[i];
        vy[s] = otra.vy[i];
    }

    std::vector<Movil> moviles() const {
        std::vector<Movil> todas;
        for (int i = 0; i < cuantas(); ++i) todas.push_back({id[i], x[i], y[i], vx[i], vy[i]});
        return todas;
    }
};
