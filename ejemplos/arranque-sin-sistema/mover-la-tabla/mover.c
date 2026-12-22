#include <stdint.h>

#define VTOR (*(volatile uint32_t *)0xE000ED08)

enum { VECTORES = 16 };
extern const uint32_t vectores[VECTORES]; // la que se grabó en la flash

alignas(128) static uint32_t copia[VECTORES];

void cambiar_el_tic(void (*nuevo)(void)) {
  for (int i = 0; i < VECTORES; i++) {
    copia[i] = vectores[i];
  }
  copia[15] = (uint32_t)nuevo;
  VTOR = (uint32_t)copia;
}
