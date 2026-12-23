#include "emisor.hpp"

Emisor::Emisor(Vector2 p, float n) : donde{p}, por_segundo{n} {}

void Emisor::avanza(float segundos) {
    for (Chispa& c : chispas) {
        c.posicion.x += c.velocidad.x * segundos;
        c.posicion.y += c.velocidad.y * segundos;
        c.le_queda -= segundos;
    }
    std::erase_if(chispas, [](const Chispa& c) { return c.le_queda <= 0; });
    std::uniform_real_distribution<float> lado{-1, 1};
    for (debe += por_segundo * segundos; debe >= 1; debe -= 1)
        chispas.push_back({donde, {lado(azar), lado(azar)}, 2});
}

int Emisor::vivas() const { return static_cast<int>(chispas.size()); }
