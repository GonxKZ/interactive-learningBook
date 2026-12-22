#include <stdint.h>

#define SYST_CSR (*(volatile uint32_t *)0xE000E010)
#define SYST_RVR (*(volatile uint32_t *)0xE000E014)

void cambiar_el_tic(void (*nuevo)(void));

volatile unsigned con_la_de_la_flash, con_la_copia;

void al_tic(void) { con_la_de_la_flash++; }
static void el_otro_tic(void) { con_la_copia++; }

int main(void) {
  SYST_RVR = 999;
  SYST_CSR = 7;
  while (con_la_de_la_flash < 3) {
  }
  cambiar_el_tic(el_otro_tic);
  while (con_la_copia < 5) {
  }
  SYST_CSR = 0;
  for (;;) {
  }
}
