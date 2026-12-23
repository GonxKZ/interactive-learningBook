#include "caja.hpp"

// region: dos
extern "C" bool con_y(const Caja& a, const Caja& b) {
    return a.desde.x <= b.hasta.x && b.desde.x <= a.hasta.x &&
           a.desde.y <= b.hasta.y && b.desde.y <= a.hasta.y &&
           a.desde.z <= b.hasta.z && b.desde.z <= a.hasta.z;
}

extern "C" bool sin_saltos(const Caja& a, const Caja& b) {
    return (a.desde.x <= b.hasta.x) & (b.desde.x <= a.hasta.x) &
           (a.desde.y <= b.hasta.y) & (b.desde.y <= a.hasta.y) &
           (a.desde.z <= b.hasta.z) & (b.desde.z <= a.hasta.z);
}
// endregion
