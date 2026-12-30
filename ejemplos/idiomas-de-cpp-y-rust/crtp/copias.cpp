// Con `this auto&&` hay una función por curva y por cada manera de usarla.
#include <utility>

#include "curvas.hpp"

class Curva {
public:
    float media(this auto&& yo) { return yo.en(0.5F); }
};
struct Recta : Curva {
    float en(float t) const { return 1 - t; }
};

float usa(Recta a, const Recta& b) {
    return a.media() + b.media() + std::move(a).media();
}
