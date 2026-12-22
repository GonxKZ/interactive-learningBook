#include <stdint.h>

/*
 * Persecución de punteros en ciclo único (barajado de Sattolo con xorshift32 de semilla fija)
 * sobre 128 nodos de 64 bytes (8 KiB en total).
 */
struct Nodo {
  uint32_t siguiente;
  uint32_t valor;
  uint64_t relleno[7];
};

static struct Nodo nodos[128] __attribute__((aligned(64)));
static uint32_t orden[128] __attribute__((aligned(64)));

static inline void salir(int codigo) {
  __asm__ volatile("syscall" : : "a"(60), "D"(codigo) : "rcx", "r11", "memory");
  __builtin_unreachable();
}

void _start(void) {
  for (uint32_t i = 0; i < 128; i++) orden[i] = i;
  uint32_t estado = 2463534242u;
  for (uint32_t i = 127; i > 0; i--) {
    estado ^= estado << 13;
    estado ^= estado >> 17;
    estado ^= estado << 5;
    uint32_t j = estado % i;
    uint32_t tmp = orden[i];
    orden[i] = orden[j];
    orden[j] = tmp;
  }
  for (uint32_t i = 0; i < 128; i++) {
    nodos[orden[i]].siguiente = orden[(i + 1) & 127u];
    nodos[orden[i]].valor = i + 1u;
  }
  volatile struct Nodo *base = nodos;
  uint32_t actual = 0;
  uint64_t suma = 0;
  for (int paso = 0; paso < 1024; paso++) {
    suma += base[actual].valor;
    actual = base[actual].siguiente;
  }
  salir(suma == 0 ? 1 : 0);
}
