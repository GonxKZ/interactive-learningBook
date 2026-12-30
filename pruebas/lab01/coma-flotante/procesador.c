/*
 * Una operación de coma flotante en el procesador, con ensamblador en línea para que no la toque el
 * compilador: ni cambia el orden de los operandos ni la calcula él.
 *
 *     procesador <formato> <modo> <operación> <subnormales>
 *
 * formato: 0 binary16, 1 binary32, 2 binary64 · modo: 0 al par, 1 hacia cero, 2 hacia arriba, 3 hacia abajo
 * operación: 0 sumar, 1 restar, 2 multiplicar, 3 dividir, 4 comparar
 * subnormales: 1, o 0 para encender FTZ y DAZ
 *
 * Lee parejas de patrones de 64 bits y escribe, por cada una, el patrón del resultado y los avisos que han
 * quedado en MXCSR: 1 inválida, 2 entre cero, 4 desborda, 8 se queda corto, 16 inexacta. Al comparar, el
 * resultado es 0 si son iguales, 1 si el primero es menor, 2 si es mayor y 3 si no tienen orden.
 *
 * Zen 4 no opera en binary16: pasa los dos números a binary32, opera ahí y redondea al volver, que es lo
 * que hace GCC con `_Float16`.
 */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

#define TANDA 4096

static uint32_t poner(uint32_t mxcsr) {
  __asm__ volatile("ldmxcsr %0" : : "m"(mxcsr));
  return mxcsr;
}

static uint64_t avisos(void) {
  uint32_t m;
  __asm__ volatile("stmxcsr %0" : "=m"(m));
  return (m & 1u) | ((m >> 2 & 1u) << 1) | ((m >> 3 & 1u) << 2) | ((m >> 4 & 1u) << 3) | ((m >> 5 & 1u) << 4);
}

#define OPERAR(sufijo, x, y, op)                                                                     \
  switch (op) {                                                                                      \
    case 0: __asm__ volatile("adds" sufijo " %1, %0" : "+x"(x) : "x"(y)); break;                     \
    case 1: __asm__ volatile("subs" sufijo " %1, %0" : "+x"(x) : "x"(y)); break;                     \
    case 2: __asm__ volatile("muls" sufijo " %1, %0" : "+x"(x) : "x"(y)); break;                     \
    default: __asm__ volatile("divs" sufijo " %1, %0" : "+x"(x) : "x"(y)); break;                    \
  }

/* UCOMISS y UCOMISD contestan en tres banderas: iguales, ZF; menor, CF; sin orden, las tres con PF. */
#define COMPARAR(sufijo, x, y)                                                                       \
  ({                                                                                                 \
    unsigned char z, p, c;                                                                           \
    __asm__ volatile("ucomis" sufijo " %4, %3\n\tsetz %0\n\tsetp %1\n\tsetc %2"                      \
                     : "=q"(z), "=q"(p), "=q"(c) : "x"(x), "x"(y) : "cc");                           \
    (uint64_t)(p ? 3 : z ? 0 : c ? 1 : 2);                                                           \
  })

static uint64_t en16(uint64_t a, uint64_t b, int op) {
  float x, y;
  __asm__ volatile("vmovd %1, %%xmm7\n\tvcvtph2ps %%xmm7, %0" : "=x"(x) : "r"((uint32_t)a) : "xmm7");
  __asm__ volatile("vmovd %1, %%xmm7\n\tvcvtph2ps %%xmm7, %0" : "=x"(y) : "r"((uint32_t)b) : "xmm7");
  if (op == 4) return COMPARAR("s", x, y);
  OPERAR("s", x, y, op)
  uint32_t r;
  /* El 4 manda redondear como diga MXCSR. */
  __asm__ volatile("vcvtps2ph $4, %1, %%xmm7\n\tvmovd %%xmm7, %0" : "=r"(r) : "x"(x) : "xmm7");
  return r & 0xffffu;
}

static uint64_t en32(uint64_t a, uint64_t b, int op) {
  union { uint32_t bits; float valor; } x = {.bits = (uint32_t)a}, y = {.bits = (uint32_t)b};
  if (op == 4) return COMPARAR("s", x.valor, y.valor);
  OPERAR("s", x.valor, y.valor, op)
  return x.bits;
}

static uint64_t en64(uint64_t a, uint64_t b, int op) {
  union { uint64_t bits; double valor; } x = {.bits = a}, y = {.bits = b};
  if (op == 4) return COMPARAR("d", x.valor, y.valor);
  OPERAR("d", x.valor, y.valor, op)
  return x.bits;
}

int main(int argc, char **argv) {
  if (argc != 5) return 2;
  const int formato = atoi(argv[1]), modo = atoi(argv[2]), op = atoi(argv[3]), subnormales = atoi(argv[4]);
  /* Campo RC de MXCSR (bits 13 y 14): 0 al par, 1 hacia −∞, 2 hacia +∞, 3 hacia cero. */
  static const uint32_t rc[4] = {0, 3, 2, 1};
  const uint32_t limpio = 0x1f80u | rc[modo] << 13 | (subnormales ? 0u : 0x8040u);
  static uint64_t entra[2 * TANDA], sale[2 * TANDA];
  size_t leidos;
  while ((leidos = fread(entra, 16, TANDA, stdin)) > 0) {
    for (size_t i = 0; i < leidos; i++) {
      const uint64_t a = entra[2 * i], b = entra[2 * i + 1];
      poner(limpio);
      sale[2 * i] = formato == 0 ? en16(a, b, op) : formato == 1 ? en32(a, b, op) : en64(a, b, op);
      sale[2 * i + 1] = avisos();
    }
    poner(0x1f80u);
    if (fwrite(sale, 16, leidos, stdout) != leidos) return 1;
  }
  return 0;
}
