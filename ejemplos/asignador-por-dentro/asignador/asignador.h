#pragma once
#include <stddef.h>

void iniciar(size_t bytes);
void *pedir(size_t bytes);
void liberar(void *p);
void pintar(const char *que);
