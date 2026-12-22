#include <stdint.h>

/* Escritura por filas y lectura por columnas en 32 x 32 enteros (zancada de 128 bytes). */
static volatile int32_t matriz[32][32] __attribute__((aligned(64)));

static inline void salir(int codigo) {
  __asm__ volatile("syscall" : : "a"(60), "D"(codigo) : "rcx", "r11", "memory");
  __builtin_unreachable();
}

void _start(void) {
  int32_t suma = 0;
  for (int fila = 0; fila < 32; fila++) {
    for (int col = 0; col < 32; col++) {
      matriz[fila][col] = fila + col;
    }
  }
  for (int col = 0; col < 32; col++) {
    for (int fila = 0; fila < 32; fila++) {
      suma += matriz[fila][col];
    }
  }
  salir(suma == 0 ? 1 : 0);
}
