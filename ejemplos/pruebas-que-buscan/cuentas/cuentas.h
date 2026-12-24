#pragma once
#include <stdint.h>

/** Lo que sale de una cuenta entre dos `Ent` de L. Si no ha podido hacerse, `fallo` dice por qué. */
typedef struct {
    int64_t valor;
    const char *fallo;
} cuenta;

cuenta opera(char signo, int64_t a, int64_t b);
