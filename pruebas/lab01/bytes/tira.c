/*
 * Guarda un número en una tira de 16 bytes y lee otro de ella. Cada línea de la entrada es un caso:
 *
 *     orden tipo_que_guarda en patrón tipo_que_lee en
 *
 * y la salida, los 16 bytes, el patrón leído y, si es un entero, su valor. En little-endian lo hace el
 * procesador con `memcpy`. En big-endian lo hace GCC, con `scalar_storage_order`: el procesador guarda y
 * lee cada campo como lo haría una máquina big-endian.
 *
 * Con `red` como primer argumento da la vuelta a cada patrón con `htons`, `htonl` y `htobe64`.
 */
#include <arpa/inet.h>
#include <endian.h>
#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define TIPOS(X)                                                                                             \
  X(0, uint8_t, uint8_t) X(1, int8_t, uint8_t) X(2, uint16_t, uint16_t) X(3, int16_t, uint16_t)              \
  X(4, uint32_t, uint32_t) X(5, int32_t, uint32_t) X(6, uint64_t, uint64_t) X(7, int64_t, uint64_t)          \
  X(8, float, uint32_t) X(9, double, uint64_t)

#define CAJA(numero, tipo, bits)                                                                             \
  struct __attribute__((packed, scalar_storage_order("big-endian"))) caja_##numero {                         \
    tipo dentro;                                                                                             \
  };
TIPOS(CAJA)

static void guardar(int big, int tipo, unsigned char *aqui, uint64_t patron) {
  switch (tipo) {
#define GUARDA(numero, tipo, bits)                                                                           \
  case numero: {                                                                                             \
    bits suyos = (bits)patron;                                                                               \
    tipo valor;                                                                                              \
    memcpy(&valor, &suyos, sizeof valor);                                                                    \
    if (big) ((struct caja_##numero *)aqui)->dentro = valor;                                                 \
    else memcpy(aqui, &valor, sizeof valor);                                                                 \
    break;                                                                                                   \
  }
    TIPOS(GUARDA)
  }
}

static uint64_t leer(int big, int tipo, const unsigned char *aqui) {
  switch (tipo) {
#define LEE(numero, tipo, bits)                                                                              \
  case numero: {                                                                                             \
    tipo valor;                                                                                              \
    bits suyos;                                                                                              \
    if (big) valor = ((const struct caja_##numero *)aqui)->dentro;                                           \
    else memcpy(&valor, aqui, sizeof valor);                                                                 \
    memcpy(&suyos, &valor, sizeof suyos);                                                                    \
    return suyos;                                                                                            \
  }
    TIPOS(LEE)
  }
  abort();
}

static void escribir_valor(int tipo, uint64_t patron) {
  switch (tipo) {
  case 0: printf("%" PRIu8, (uint8_t)patron); break;
  case 1: printf("%" PRId8, (int8_t)patron); break;
  case 2: printf("%" PRIu16, (uint16_t)patron); break;
  case 3: printf("%" PRId16, (int16_t)patron); break;
  case 4: printf("%" PRIu32, (uint32_t)patron); break;
  case 5: printf("%" PRId32, (int32_t)patron); break;
  case 6: printf("%" PRIu64, patron); break;
  case 7: printf("%" PRId64, (int64_t)patron); break;
  default: printf("real");
  }
}

int main(int cuantos, char **argumentos) {
  if (cuantos > 1 && strcmp(argumentos[1], "red") == 0) {
    uint64_t x;
    while (scanf("%" SCNx64, &x) == 1)
      printf("%x %x %" PRIx64 " %x %x %" PRIx64 "\n", htons((uint16_t)x), htonl((uint32_t)x), htobe64(x),
             __builtin_bswap16((uint16_t)x), __builtin_bswap32((uint32_t)x), __builtin_bswap64(x));
    return 0;
  }
  int big, uno, en_uno, otro, en_otro;
  uint64_t patron;
  while (scanf("%d %d %d %" SCNx64 " %d %d", &big, &uno, &en_uno, &patron, &otro, &en_otro) == 6) {
    unsigned char *tira = calloc(16, 1);
    if (tira == NULL) return 1;
    guardar(big, uno, tira + en_uno, patron);
    for (int en = 0; en < 16; en++) printf("%02x", tira[en]);
    uint64_t leido = leer(big, otro, tira + en_otro);
    printf(" %" PRIx64 " ", leido);
    escribir_valor(otro, leido);
    putchar('\n');
    free(tira);
  }
  return 0;
}
