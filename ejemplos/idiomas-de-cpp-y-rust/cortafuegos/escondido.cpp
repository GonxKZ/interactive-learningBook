#include "emisor.hpp"

#include <random>
#include <vector>

// region: dentro
struct Emisor::Dentro {
    struct Chispa {
        Vector2 posicion, velocidad;
        float le_queda;
    };
    Vector2 donde;
    float por_segundo;
    float debe = 0;
    std::vector<Chispa> chispas{};
    std::mt19937 azar{2026};
};

Emisor::Emisor(Vector2 donde, float por_segundo)
    : d{std::make_unique<Dentro>(donde, por_segundo)} {}
Emisor::~Emisor() = default;

int Emisor::vivas() const { return static_cast<int>(d->chispas.size()); }
// endregion

void Emisor::avanza(float segundos) {
    for (Dentro::Chispa& c : d->chispas) {
        c.posicion.x += c.velocidad.x * segundos;
        c.posicion.y += c.velocidad.y * segundos;
        c.le_queda -= segundos;
    }
    std::erase_if(d->chispas,
                  [](const Dentro::Chispa& c) { return c.le_queda <= 0; });
    std::uniform_real_distribution<float> lado{-1, 1};
    for (d->debe += d->por_segundo * segundos; d->debe >= 1; d->debe -= 1)
        d->chispas.push_back({d->donde, {lado(d->azar), lado(d->azar)}, 2});
}
