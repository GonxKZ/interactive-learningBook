#pragma once
#include <random>
#include <vector>

#include "vector2.hpp"

// region: vista
class Emisor {
public:
    Emisor(Vector2 donde, float por_segundo);
    void avanza(float segundos);
    int vivas() const;

private:
    struct Chispa {
        Vector2 posicion, velocidad;
        float le_queda;
    };
    Vector2 donde;
    float por_segundo;
    float debe = 0;
    std::vector<Chispa> chispas;
    std::mt19937 azar{2026};
};
// endregion
