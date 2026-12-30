/*
 * Ejecuta listas de operaciones con el malloc de verdad y cuenta, después de cada una, dónde ha quedado el
 * montón. Lee por la entrada estándar una historia por línea:
 *
 *   +N    pedir N bytes            -K    liberar lo que devolvió la operación K
 *   ~K,N  cambiar K a N bytes      !     malloc_trim(0)
 *
 * y escribe, también una por línea y con las operaciones separadas por espacios, cuatro números:
 *
 *   posición,utilizables,montón,residentes
 *
 * La posición se cuenta desde el principio del montón, y es -1 si el bloque está fuera de él. «utilizables»
 * es lo que dice malloc_usable_size; «montón», hasta dónde llega `brk`; «residentes», cuántas de sus páginas
 * están en memoria física, según mincore.
 *
 * Con el argumento `callado` no mira ni escribe nada, para poder contar con `strace -f` las llamadas al
 * sistema que son de malloc.
 *
 * Cada historia corre en un proceso nuevo, que no ha pedido nada antes. El programa no usa stdio, porque
 * stdio también pide memoria.
 */
#define _GNU_SOURCE
#include <malloc.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>

enum { MAXIMO = 4096, PAGINA = 4096 };

static char entrada[1 << 26];
static char salida[1 << 20];
static size_t escrito;
static unsigned char paginas[1 << 20];
static void *bloques[MAXIMO];
static int callado;

static void vaciar(void) {
  if (write(1, salida, escrito) != (ssize_t)escrito) _exit(2);
  escrito = 0;
}

static void numero(long valor) {
  char cifras[24];
  int cuantas = 0;
  if (valor < 0) {
    salida[escrito++] = '-';
    valor = -valor;
  }
  do {
    cifras[cuantas++] = (char)('0' + valor % 10);
    valor /= 10;
  } while (valor > 0);
  while (cuantas > 0) salida[escrito++] = cifras[--cuantas];
}

static long leer(const char **p) {
  long valor = 0;
  while (**p >= '0' && **p <= '9') valor = valor * 10 + (*(*p)++ - '0');
  return valor;
}

static void historia(const char *p) {
  char *principio = callado ? NULL : sbrk(0);
  if ((unsigned long)principio % PAGINA != 0) _exit(3);
  for (int operacion = 0; *p != '\n'; operacion++) {
    char que = *p++;
    void *bloque = NULL;
    if (que == '+') {
      long bytes = leer(&p);
      bloque = malloc((size_t)bytes);
      memset(bloque, 1, (size_t)bytes);
    } else if (que == '-') {
      free(bloques[leer(&p)]);
    } else if (que == '~') {
      long cual = leer(&p);
      p++;
      long bytes = leer(&p);
      bloque = realloc(bloques[cual], (size_t)bytes);
      memset(bloque, 1, (size_t)bytes);
    } else {
      malloc_trim(0);
    }
    bloques[operacion] = bloque;
    if (*p == ' ') p++;
    if (callado) continue;

    char *fin = sbrk(0);
    long monton = fin - principio;
    long residentes = 0;
    if (monton > 0) {
      if (mincore(principio, (size_t)monton, paginas) != 0) _exit(4);
      for (long i = 0; i < monton / PAGINA; i++) residentes += paginas[i] & 1;
    }
    char *donde = bloque;
    numero(donde >= principio && donde < fin ? donde - principio : -1);
    salida[escrito++] = ',';
    numero((long)malloc_usable_size(bloque));
    salida[escrito++] = ',';
    numero(monton);
    salida[escrito++] = ',';
    numero(residentes);
    salida[escrito++] = *p == '\n' ? '\n' : ' ';
    if (escrito > sizeof salida - 256) vaciar();
  }
  vaciar();
}

int main(int cuantos, char **argumentos) {
  callado = cuantos > 1 && strcmp(argumentos[1], "callado") == 0;
  size_t leido = 0;
  for (;;) {
    ssize_t n = read(0, entrada + leido, sizeof entrada - leido - 1);
    if (n < 0) return 1;
    if (n == 0) break;
    leido += (size_t)n;
  }
  for (const char *p = entrada; p < entrada + leido;) {
    pid_t hijo = fork();
    if (hijo == 0) {
      historia(p);
      _exit(0);
    }
    int estado = 0;
    if (hijo < 0 || waitpid(hijo, &estado, 0) != hijo || estado != 0) return 5;
    while (*p++ != '\n') {
    }
  }
  return 0;
}
