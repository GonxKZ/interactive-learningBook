// Lo que rodea a los programas de C: el nodo, el registro de lo que pasa y un proceso por programa.
// El generador sustituye PROGRAMAS.
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/wait.h>
#include <unistd.h>
#include <sanitizer/lsan_interface.h>

static void anotar(const char *que, const char *nombre) {
  char linea[64];
  int largo = snprintf(linea, sizeof linea, "%s%s", que, nombre);
  if (write(1, linea, (size_t)largo) < 0) _exit(9);
}

struct Nodo { const char *nombre; struct Nodo *izq; struct Nodo *der; };

// Del revés, para que LeakSanitizer no las tome por punteros que sujetan los nodos.
struct Apunte { uintptr_t alreves; const char *nombre; };
static struct Apunte apuntes[256];
static int cuantos = 0;

static struct Nodo *nuevo(const char *nombre) {
  struct Nodo *nodo = calloc(1, sizeof *nodo);
  nodo->nombre = nombre;
  apuntes[cuantos].alreves = ~(uintptr_t)nodo;
  apuntes[cuantos++].nombre = nombre;
  return nodo;
}

static void devolver(void *bloque) {
  free(bloque);
  for (int uno = 0; uno < cuantos; uno++) {
    if (apuntes[uno].nombre && apuntes[uno].alreves == ~(uintptr_t)bloque) {
      anotar("-", apuntes[uno].nombre);
      apuntes[uno].nombre = NULL;
    }
  }
}
#define free devolver

static void usar(const struct Nodo *nodo) { if (nodo) anotar("=", nodo->nombre); }
static void paso(void) { anotar("|", ""); }

PROGRAMAS

int main(void) {
  for (int uno = 0; uno < TOTAL; uno++) {
    anotar("\n@", "");
    pid_t hijo = fork();
    if (hijo == 0) {
      dup2(1, 2);
      programas[uno]();
      paso();
      int fugas = __lsan_do_recoverable_leak_check();
      anotar(fugas ? "\n$F" : "\n$", "");
      for (int otro = 0; otro < cuantos; otro++) if (apuntes[otro].nombre) anotar(" ", apuntes[otro].nombre);
      _exit(0);
    }
    int salida = 0;
    waitpid(hijo, &salida, 0);
    if (salida != 0) anotar("\n!", "");
  }
  _exit(0);
}
