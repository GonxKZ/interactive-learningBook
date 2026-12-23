#include <stdio.h>

static void (*al_ganar)(void);

static void felicita(void) { puts("¡Has ganado!"); }

void prepara(void) { al_ganar = felicita; }

int main(void) { al_ganar(); }
