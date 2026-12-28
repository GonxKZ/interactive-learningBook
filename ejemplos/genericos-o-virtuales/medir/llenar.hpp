#pragma once
#include "figuras.hpp"
#include <random>

constexpr int cuantas = 1'000'000;

void al_azar(auto meter) {
    std::mt19937 azar{7};
    for (int i = 0; i < cuantas; ++i) {
        double x = 1 + azar() % 9, y = 1 + azar() % 9;
        meter(azar() % 3, x, y);
    }
}

inline void meter(con_virtual::Lista& v, unsigned que, double x, double y) {
    namespace n = con_virtual;
    if (que == 0) v.push_back(std::make_unique<n::Circulo>(x));
    if (que == 1) v.push_back(std::make_unique<n::Rectangulo>(x, y));
    if (que == 2) v.push_back(std::make_unique<n::Triangulo>(x, y));
}
inline void llenar(con_virtual::Lista& v) {
    v.reserve(cuantas);
    al_azar([&](unsigned que, double x, double y) { meter(v, que, x, y); });
}
inline void llenar(con_variant::Lista& v) {
    v.reserve(cuantas);
    al_azar([&](unsigned que, double x, double y) {
        if (que == 0) v.push_back(Circulo{x});
        if (que == 1) v.push_back(Rectangulo{x, y});
        if (que == 2) v.push_back(Triangulo{x, y});
    });
}
inline void llenar(con_plantilla::Lista& v) {
    v.circulos.reserve(cuantas / 3 + 1000);
    v.rectangulos.reserve(cuantas / 3 + 1000);
    v.triangulos.reserve(cuantas / 3 + 1000);
    al_azar([&](unsigned que, double x, double y) {
        if (que == 0) v.circulos.push_back({x});
        if (que == 1) v.rectangulos.push_back({x, y});
        if (que == 2) v.triangulos.push_back({x, y});
    });
}
