#include <stddef.h>

struct ajustes {
    float gravedad;
    float rebote;
};

float caida(const struct ajustes *a, size_t mide, float segundos);
