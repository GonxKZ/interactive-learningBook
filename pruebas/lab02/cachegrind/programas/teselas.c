#include <stdint.h>

/* Transposición por teselas de 8 x 8 en matrices de 32 x 32 enteros (4 KiB + 4 KiB). */
static volatile int32_t origen[32][32] __attribute__((aligned(64)));
static volatile int32_t destino[32][32] __attribute__((aligned(64)));

static inline void salir(int codigo) {
  __asm__ volatile("syscall" : : "a"(60), "D"(codigo) : "rcx", "r11", "memory");
  __builtin_unreachable();
}

void _start(void) {
  for (int f = 0; f < 32; f++) {
    for (int c = 0; c < 32; c++) {
      origen[f][c] = f * 31 + c;
    }
  }
  for (int bf = 0; bf < 32; bf += 8) {
    for (int bc = 0; bc < 32; bc += 8) {
      for (int f = bf; f < bf + 8; f++) {
        for (int c = bc; c < bc + 8; c++) {
          destino[c][f] = origen[f][c];
        }
      }
    }
  }
  int32_t control = destino[0][0] + destino[31][31];
  salir(control == 0 ? 1 : 0);
}
