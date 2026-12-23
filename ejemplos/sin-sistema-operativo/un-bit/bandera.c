#include <stdint.h>

#define BANDERAS (*(volatile uint32_t *)0x20000100)
#define BIT_5 (*(volatile uint32_t *)0x22002014)

void encender_en_la_palabra(void) {
  BANDERAS = BANDERAS | (1u << 5);
}

void encender_en_el_alias(void) {
  BIT_5 = 1;
}
