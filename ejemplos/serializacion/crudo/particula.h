#include <stdint.h>

// region: particula
struct particula {
    uint32_t id;
    float x, y, vx, vy;
#ifdef CON_MASA
    float masa;     // la añadió la versión 2
#endif
    uint32_t color, edad;
};
// endregion
