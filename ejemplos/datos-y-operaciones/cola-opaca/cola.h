#pragma once
#include <stdbool.h>

struct cola;

struct cola *cola_crear(void);
bool cola_poner(struct cola *c, int dato);
bool cola_sacar(struct cola *c, int *dato);
void cola_destruir(struct cola *c);
