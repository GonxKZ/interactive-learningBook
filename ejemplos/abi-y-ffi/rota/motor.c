#include "motor.h"

float caida(const struct ajustes *a, float segundos) {
    return a->gravedad * segundos * segundos / 2;
}
