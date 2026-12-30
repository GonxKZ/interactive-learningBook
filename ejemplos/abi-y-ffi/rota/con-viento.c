#include "motor.h"

float caida(const struct ajustes *a, float segundos) {
    float tira = a->gravedad - a->viento;
    return tira * segundos * segundos / 2;
}
