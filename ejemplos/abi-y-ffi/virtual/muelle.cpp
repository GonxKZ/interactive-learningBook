#include "fuerza.h"

struct Muelle final : Fuerza {
    float en_reposo() const { return 0; }
    float en_x(float x) const { return -2 * x; }
    float en_y(float y) const { return -3 * y; }
};

const Fuerza &muelle() {
    static const Muelle uno;
    return uno;
}
