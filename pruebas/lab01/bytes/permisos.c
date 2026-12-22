/*
 * Lee unos bytes a través de un puntero, y deja que lo juzgue un detector. Se compila dos veces con Clang 21:
 * con `-fsanitize=type`, que vigila el tipo con el que se escribió cada byte, y con `-fsanitize=alignment`.
 *
 * Cada línea de la entrada es un caso: `escrito cómo en leído en`. `escrito` es un tipo, 10 para un texto y 11
 * si no se ha escrito nada, y `cómo`, un 0 si se copia de una variable y un 1 si se escribe con un puntero. La
 * salida es un 1 si el detector ha protestado y un 0 si no.
 *
 * El detector de tipos avisa por la salida de errores, que aquí es un archivo en memoria: si ha crecido, ha
 * protestado. El de direcciones avisa una sola vez por línea de código, así que se compila en modo trampa, y la
 * señal que lanza se recoge para seguir con el caso siguiente.
 */
#define _GNU_SOURCE
#include <setjmp.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>

#define TIPOS(X)                                                                                             \
  X(0, uint8_t) X(1, int8_t) X(2, uint16_t) X(3, int16_t) X(4, uint32_t) X(5, int32_t) X(6, uint64_t)        \
  X(7, int64_t) X(8, float) X(9, double)

static volatile uint64_t sumidero;
static sigjmp_buf salto;

static void al_detenerse(int senal) {
  (void)senal;
  siglongjmp(salto, 1);
}

static void escribir(int tipo, int con_puntero, unsigned char *aqui) {
  switch (tipo) {
#define ESCRIBE(numero, tipo)                                                                                \
  case numero: {                                                                                             \
    tipo valor = 1;                                                                                          \
    if (con_puntero) *(tipo *)aqui = valor;                                                                  \
    else memcpy(aqui, &valor, sizeof valor);                                                                 \
    break;                                                                                                   \
  }
    TIPOS(ESCRIBE)
  case 10: {
    char texto[] = "HOLA";
    memcpy(aqui, texto, 4);
    break;
  }
  default: break;
  }
}

static void leer(int tipo, unsigned char *aqui) {
  switch (tipo) {
#define LEE(numero, tipo)                                                                                    \
  case numero: sumidero = (uint64_t)*(tipo *)aqui; break;
    TIPOS(LEE)
  }
}

int main(void) {
  signal(SIGILL, al_detenerse);
  int avisos = memfd_create("avisos", 0);
  if (avisos < 0 || dup2(avisos, 2) != 2) return 1;
  int escrito, con_puntero, en_escrito, leido, en_leido;
  while (scanf("%d %d %d %d %d", &escrito, &con_puntero, &en_escrito, &leido, &en_leido) == 5) {
    /* Memoria recién pedida: no guarda el tipo de lo que hubiera en ella en el caso anterior. */
    unsigned char *tira = calloc(16, 1);
    if (tira == NULL) return 1;
    off_t antes = lseek(avisos, 0, SEEK_CUR);
    volatile int parado = 0;
    if (sigsetjmp(salto, 1) == 0) {
      escribir(escrito, con_puntero, tira + en_escrito);
      leer(leido, tira + en_leido);
    } else {
      parado = 1;
    }
    puts(parado || lseek(avisos, 0, SEEK_CUR) > antes ? "1" : "0");
    free(tira);
  }
  return 0;
}
