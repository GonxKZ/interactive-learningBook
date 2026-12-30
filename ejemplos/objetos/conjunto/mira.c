#include "conjunto.h"

int primero(const conjunto *c) { return c->numeros[0]; }
int medida(void) { return (int)sizeof(conjunto); }
