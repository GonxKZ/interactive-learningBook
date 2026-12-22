/*
 * Lee unos bytes a través de un puntero, y deja que lo juzgue un detector. Se compila dos veces con Clang 21:
 * con `-fsanitize=type`, que vigila el tipo con el que se escribió cada byte, y con `-fsanitize=alignment`.
 *
 * Cada línea de la entrada es un caso: `escrito en leído en`. `escrito` es un tipo, 10 para un texto y 11
 * si no se ha escrito nada. Cada caso se ejecuta en un proceso aparte, y la salida es un 1 si el detector ha
 * protestado y un 0 si no.
 */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

#define TIPOS(X)                                                                                             \
  X(0, uint8_t) X(1, int8_t) X(2, uint16_t) X(3, int16_t) X(4, uint32_t) X(5, int32_t) X(6, uint64_t)        \
  X(7, int64_t) X(8, float) X(9, double)

static volatile uint64_t sumidero;

static void escribir(int tipo, unsigned char *aqui) {
  switch (tipo) {
#define ESCRIBE(numero, tipo)                                                                                \
  case numero: {                                                                                             \
    tipo valor = 1;                                                                                          \
    memcpy(aqui, &valor, sizeof valor);                                                                      \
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
  int escrito, en_escrito, leido, en_leido;
  while (scanf("%d %d %d %d", &escrito, &en_escrito, &leido, &en_leido) == 4) {
    int tubo[2];
    fflush(stdout);
    if (pipe(tubo) != 0) return 1;
    pid_t hijo = fork();
    if (hijo < 0) return 1;
    if (hijo == 0) {
      dup2(tubo[1], 2);
      close(tubo[0]);
      close(tubo[1]);
      unsigned char *tira = calloc(16, 1);
      if (tira == NULL) _exit(3);
      escribir(escrito, tira + en_escrito);
      leer(leido, tira + en_leido);
      _exit(0);
    }
    close(tubo[1]);
    char aviso[4096];
    ssize_t total = 0, n;
    while ((n = read(tubo[0], aviso, sizeof aviso)) > 0) total += n;
    close(tubo[0]);
    int estado;
    waitpid(hijo, &estado, 0);
    if (!WIFEXITED(estado)) return 2;
    puts(total > 0 || WEXITSTATUS(estado) != 0 ? "1" : "0");
  }
  return 0;
}
