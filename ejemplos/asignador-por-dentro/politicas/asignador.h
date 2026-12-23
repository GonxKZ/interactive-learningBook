#pragma once
#include <stddef.h>

enum politica { PRIMERO, PRIMERO_POR_DIRECCION, SIGUIENTE, MEJOR, PEOR, CUANTAS };

void iniciar(size_t bytes, enum politica politica);
void *pedir(size_t bytes);
void liberar(void *p);
void pintar(const char *que);

extern size_t mirados; // huecos que se han mirado al buscar
