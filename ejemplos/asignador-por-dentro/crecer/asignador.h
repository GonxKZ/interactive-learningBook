#pragma once
#include <stddef.h>

void iniciar(size_t bytes);
void *pedir(size_t bytes);
void liberar(void *p);
void *crecer(void *p, size_t bytes);
void pintar(const char *que);
