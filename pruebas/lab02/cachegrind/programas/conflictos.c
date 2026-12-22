#include <stdint.h>

/*
 * Accesos separados 512 bytes (ocho líneas de 64 B): caen en el mismo conjunto en cachés
 * pequeñas directas o de 2 vías y dejan de estorbarse al subir la asociatividad.
 */
static volatile uint64_t tabla[16][64] __attribute__((aligned(4096)));

static inline void salir(int codigo) {
  __asm__ volatile("syscall" : : "a"(60), "D"(codigo) : "rcx", "r11", "memory");
  __builtin_unreachable();
}

void _start(void) {
  uint64_t suma = 0;
  for (int ronda = 0; ronda < 24; ronda++) {
    for (int bloque = 0; bloque < 9; bloque++) {
      tabla[bloque][0] = (uint64_t)(ronda + bloque);
      suma += tabla[bloque][0];
    }
  }
  for (int ronda = 0; ronda < 24; ronda++) {
    for (int bloque = 0; bloque < 5; bloque++) {
      suma += tabla[bloque][1];
    }
  }
  salir(suma == 0 ? 1 : 0);
}
