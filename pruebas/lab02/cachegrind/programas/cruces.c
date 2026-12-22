#include <stdint.h>

/*
 * Lecturas, escrituras y modificaciones en memoria (`addl`) sin alinear que cruzan bordes de
 * 32, 64 y 128 bytes, mezcladas con accesos alineados y relecturas parciales.
 */
static volatile unsigned char zona[4096] __attribute__((aligned(128)));

static inline void sumar_en_memoria(volatile void *dir) {
  __asm__ volatile("addl $1, (%0)" : : "r"(dir) : "memory");
}

static inline void salir(int codigo) {
  __asm__ volatile("syscall" : : "a"(60), "D"(codigo) : "rcx", "r11", "memory");
  __builtin_unreachable();
}

void _start(void) {
  uint64_t acc = 0;
  /* Bordes de 32, 64 y 128 bytes: desplazamientos 30, 62, 124 y 126 en cada bloque de 128 B. */
  static const int desplazamientos[4] = {30, 62, 124, 126};
  for (int bloque = 0; bloque < 30; bloque++) {
    int base = bloque * 128;
    for (int k = 0; k < 4; k++) {
      int pos = base + desplazamientos[k];
      *(volatile uint32_t *)(zona + pos) = (uint32_t)(bloque + k);
      acc += *(volatile uint32_t *)(zona + pos);
      sumar_en_memoria(zona + pos);
    }
  }
  /* Segunda vuelta: aciertos parciales (una mitad en caché, la otra fuera) y cruces de 8 bytes. */
  for (int bloque = 29; bloque >= 0; bloque--) {
    int pos = bloque * 128 + 60;
    acc += *(volatile uint64_t *)(zona + pos);
    *(volatile uint64_t *)(zona + pos) = acc;
  }
  salir(acc == 0 ? 1 : 0);
}
