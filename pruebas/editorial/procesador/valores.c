/*
 * Lo que da el procesador para muchos valores de cada tipo que enseña <Bytes>. Lo usa comparar.ts.
 *
 *   valores <tipo> <cuantos>
 *
 * Por cada caso escribe una línea con el valor y los bytes que ocupa, en el orden en que están en la memoria.
 * Los casos salen de un generador con semilla (splitmix64), y casos.ts repite el mismo en TypeScript.
 */
#define _GNU_SOURCE
#include <iconv.h>
#include <inttypes.h>
#include <locale.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <uchar.h>

static uint64_t estado = 0x1954;

static uint64_t azar(void) {
  uint64_t z = (estado += 0x9e3779b97f4a7c15u);
  z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9u;
  z = (z ^ (z >> 27)) * 0x94d049bb133111ebu;
  return z ^ (z >> 31);
}

static void bytes(const void *objeto, size_t cuantos) {
  unsigned char copia[16];
  memcpy(copia, objeto, cuantos);
  putchar(' ');
  for (size_t i = 0; i < cuantos; i++) printf("%02x", copia[i]);
}

/* «1.40129846…e-45»: todas las cifras que hacen falta, sin ceros de relleno. */
static void todas_las_cifras(double valor) {
  static char texto[1200];
  snprintf(texto, sizeof texto, "%.1100e", valor);
  char *e = strchr(texto, 'e');
  char *fin = e;
  while (fin[-1] == '0') fin--;
  if (fin[-1] == '.') fin--;
  printf(" %.*s%s", (int)(fin - texto), texto, e);
}

#define ENTERO(tipo, formato)                                                                                \
  for (long i = 0; i < cuantos; i++) {                                                                       \
    tipo valor = (tipo)(azar() >> (azar() % 64));                                                            \
    printf("%" formato, valor);                                                                              \
    bytes(&valor, sizeof valor);                                                                             \
    putchar('\n');                                                                                           \
  }

/*
 * Un patrón al azar, con sus cifras justas (las primeras que vuelven al mismo valor) y con todas; y un número
 * escrito al azar, con el patrón que le toca.
 */
#define FLOTANTE(tipo, entero, leer, cifras)                                                                 \
  for (long i = 0; i < cuantos; i++) {                                                                       \
    entero patron = (entero)azar();                                                                          \
    tipo valor;                                                                                              \
    memcpy(&valor, &patron, sizeof valor);                                                                   \
    double exacto = (double)valor;                                                                           \
    if (exacto != exacto || exacto - exacto != 0) {                                                          \
      printf("sin cifras");                                                                                  \
    } else {                                                                                                 \
      char texto[64];                                                                                        \
      for (int p = 0; p < cifras; p++) {                                                                     \
        snprintf(texto, sizeof texto, "%.*e", p, exacto);                                                    \
        tipo leido = (tipo)leer(texto, NULL);                                                                \
        if (memcmp(&leido, &valor, sizeof valor) == 0) break;                                                \
      }                                                                                                      \
      fputs(texto, stdout);                                                                                  \
      todas_las_cifras(exacto);                                                                              \
    }                                                                                                        \
    bytes(&valor, sizeof valor);                                                                             \
    char escrito[64];                                                                                        \
    uint64_t mantisa = azar() >> (azar() % 64);                                                              \
    int exponente = (int)(azar() % 100) - 60;                                                                \
    snprintf(escrito, sizeof escrito, "%" PRIu64 "e%d", mantisa, exponente);                                 \
    tipo redondeado = (tipo)leer(escrito, NULL);                                                             \
    printf(" %s", escrito);                                                                                  \
    bytes(&redondeado, sizeof redondeado);                                                                   \
    putchar('\n');                                                                                           \
  }

/* Un punto de código al azar que no sea media pareja, con tantos bits como toque. */
static char32_t caracter(void) {
  for (;;) {
    char32_t codigo = (char32_t)((azar() & 0x1fffff) >> (azar() % 21));
    if (codigo > 0 && codigo <= 0x10ffff && (codigo < 0xd800 || codigo > 0xdfff)) return codigo;
  }
}

int main(int argc, char **argv) {
  if (argc != 3) return 2;
  const char *tipo = argv[1];
  long cuantos = atol(argv[2]);
  if (setlocale(LC_CTYPE, "C.UTF-8") == NULL) return 3;

  if (strcmp(tipo, "uint8") == 0) { ENTERO(uint8_t, PRIu8) }
  else if (strcmp(tipo, "int8") == 0) { ENTERO(int8_t, PRId8) }
  else if (strcmp(tipo, "uint16") == 0) { ENTERO(uint16_t, PRIu16) }
  else if (strcmp(tipo, "int16") == 0) { ENTERO(int16_t, PRId16) }
  else if (strcmp(tipo, "uint32") == 0) { ENTERO(uint32_t, PRIu32) }
  else if (strcmp(tipo, "int32") == 0) { ENTERO(int32_t, PRId32) }
  else if (strcmp(tipo, "uint64") == 0) { ENTERO(uint64_t, PRIu64) }
  else if (strcmp(tipo, "int64") == 0) { ENTERO(int64_t, PRId64) }
  /* Pasar por float o double redondearía dos veces: se lee con 113 bits y se convierte de una vez. */
  else if (strcmp(tipo, "float16") == 0) { FLOTANTE(_Float16, uint16_t, strtof128, 5) }
  else if (strcmp(tipo, "bfloat16") == 0) { FLOTANTE(__bf16, uint16_t, strtof128, 4) }
  else if (strcmp(tipo, "float32") == 0) { FLOTANTE(float, uint32_t, strtof, 9) }
  else if (strcmp(tipo, "float64") == 0) { FLOTANTE(double, uint64_t, strtod, 17) }
  else if (strcmp(tipo, "utf8") == 0) {
    for (long i = 0; i < cuantos; i++) {
      char32_t codigo = caracter();
      char texto[8];
      mbstate_t paso = {0};
      size_t largo = c32rtomb(texto, codigo, &paso);
      if (largo == (size_t)-1) return 4;
      printf("%x", (unsigned)codigo);
      bytes(texto, largo);
      putchar('\n');
    }
  } else if (strcmp(tipo, "utf16") == 0) {
    iconv_t conversor = iconv_open("UTF-16LE", "UTF-32LE");
    if (conversor == (iconv_t)-1) return 5;
    for (long i = 0; i < cuantos; i++) {
      char32_t codigo = caracter();
      char salida[8];
      char *desde = (char *)&codigo, *hacia = salida;
      size_t quedan = sizeof codigo, caben = sizeof salida;
      if (iconv(conversor, &desde, &quedan, &hacia, &caben) == (size_t)-1) return 6;
      printf("%x", (unsigned)codigo);
      bytes(salida, sizeof salida - caben);
      putchar('\n');
    }
    iconv_close(conversor);
  } else {
    return 2;
  }
  return 0;
}
