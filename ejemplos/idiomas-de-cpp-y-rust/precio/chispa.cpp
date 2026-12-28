#include "chispa.hpp"

EnOtroArchivo::EnOtroArchivo(float y) : y{y} {}
float EnOtroArchivo::altura() const { return y; }

struct ConPuntero::Dentro {
    float x, y, vx, vy, le_queda;
};
ConPuntero::ConPuntero(float y) : d{new Dentro{0, y, 0, 0, 2}} {}
ConPuntero::ConPuntero(ConPuntero&&) noexcept = default;
ConPuntero& ConPuntero::operator=(ConPuntero&&) noexcept = default;
ConPuntero::~ConPuntero() = default;
float ConPuntero::altura() const { return d->y; }
