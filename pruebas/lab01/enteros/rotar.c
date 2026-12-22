/*
 * Las expresiones que la mesa `enteros` enseña para rotar en C (src/domain/laboratorios/lab01/enteros/veredicto.ts),
 * comparadas con las instrucciones ROL y ROR de la CPU.
 *
 * Prueba las 256 cuentas de un byte, el cero incluido, con cada valor de 8 bits y con 256 al azar de 16, 32 y 64.
 * Se compila con UBSan, que para el programa si alguna cuenta es comportamiento indefinido. `contrastar.ts` lo
 * compila también a ensamblador y comprueba que cada función se queda en una sola instrucción de rotar.
 */
#include <stdio.h>

#define ROTAR(T, bits, IZQUIERDA, DERECHA)                      \
  T izquierda##bits(T a, unsigned n) { return IZQUIERDA; }      \
  T derecha##bits(T a, unsigned n) { return DERECHA; }

ROTAR(unsigned char, 8, (unsigned char)(a << (n & 7) | a >> (-n & 7)), (unsigned char)(a >> (n & 7) | a << (-n & 7)))
ROTAR(unsigned short, 16, (unsigned short)(a << (n & 15) | a >> (-n & 15)), (unsigned short)(a >> (n & 15) | a << (-n & 15)))
ROTAR(unsigned int, 32, a << (n & 31) | a >> (-n & 31), a >> (n & 31) | a << (-n & 31))
ROTAR(unsigned long, 64, a << (n & 63) | a >> (-n & 63), a >> (n & 63) | a << (-n & 63))

/* xorshift64 */
static unsigned long azar(void) {
  static unsigned long z = 1;
  z ^= z << 13;
  z ^= z >> 7;
  z ^= z << 17;
  return z;
}

static unsigned long casos, distintos;

#define COMPARAR(T, bits)                                       \
  for (unsigned n = 0; n < 256; n++)                            \
    for (unsigned k = 0; k < 256; k++) {                        \
      T a = bits == 8 ? (T)k : (T)azar();                       \
      T rol = a, ror = a;                                       \
      __asm__("rol %b1, %0" : "+r"(rol) : "c"(n) : "cc");       \
      __asm__("ror %b1, %0" : "+r"(ror) : "c"(n) : "cc");       \
      distintos += izquierda##bits(a, n) != rol;                \
      distintos += derecha##bits(a, n) != ror;                  \
      casos += 2;                                               \
    }

int main(void) {
  COMPARAR(unsigned char, 8)
  COMPARAR(unsigned short, 16)
  COMPARAR(unsigned int, 32)
  COMPARAR(unsigned long, 64)
  printf("%lu %lu\n", casos, distintos);
  return distintos != 0;
}
