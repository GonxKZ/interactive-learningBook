#include <stdint.h>

struct lugar {
    const char *nombre;
    uint16_t generacion;
};

const char *busca(const struct lugar *lugares, uint32_t handle) {
    uint32_t lugar = handle & 0xffff, generacion = handle >> 16;
    if (lugar >= 4 || lugares[lugar].generacion != generacion)
        return nullptr;
    return lugares[lugar].nombre;
}
