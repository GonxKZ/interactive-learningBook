#include <stddef.h>

struct ajustes {
    float gravedad;
    float rebote;
    float viento;
};

float caida(const struct ajustes *a, size_t mide, float segundos);
