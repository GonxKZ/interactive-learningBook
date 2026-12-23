#pragma once
#include <cassert>

struct Vector2 {
    float x = 0, y = 0;
};

// region: publica
class FuerzaPublica {
public:
    virtual ~FuerzaPublica() = default;
    virtual Vector2 en(Vector2 donde, float masa) const = 0;
};
// endregion

// region: nvi
class Fuerza {
public:
    virtual ~Fuerza() = default;
    Vector2 en(Vector2 donde, float masa) const {
        assert(masa > 0);
        return calcula(donde, masa);
    }

private:
    virtual Vector2 calcula(Vector2 donde, float masa) const = 0;
};
// endregion
