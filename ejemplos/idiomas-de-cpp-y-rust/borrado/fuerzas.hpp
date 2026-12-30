#pragma once
#include "fuerza.hpp"

// region: tipos
struct Peso {
    float g = 9.8F;
    Vector2 en(Vector2) const { return {0, -g}; }
};
struct Viento {
    float fuerza = 1, desde = 0, hasta = 100;
    Vector2 en(Vector2 p) const {
        return {p.y >= desde && p.y < hasta ? fuerza : 0, 0};
    }
};
struct Iman {
    Vector2 centro;
    float tira = 1;
    Vector2 en(Vector2 p) const {
        return {(centro.x - p.x) * tira, (centro.y - p.y) * tira};
    }
};
// endregion

namespace jerarquia {
// region: jerarquia
struct Fuerza {
    virtual ~Fuerza() = default;
    virtual Vector2 en(Vector2 p) const = 0;
};
struct Peso final : Fuerza {
    float g = 9.8F;
    Vector2 en(Vector2) const override { return {0, -g}; }
};
// endregion
struct Viento final : Fuerza {
    float fuerza = 1, desde = 0, hasta = 100;
    Vector2 en(Vector2 p) const override {
        return {p.y >= desde && p.y < hasta ? fuerza : 0, 0};
    }
};
struct Iman final : Fuerza {
    Vector2 centro;
    float tira = 1;
    Vector2 en(Vector2 p) const override {
        return {(centro.x - p.x) * tira, (centro.y - p.y) * tira};
    }
};
}  // namespace jerarquia
