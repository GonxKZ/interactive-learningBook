/*
 * Apunta cada malloc, calloc, realloc y free de un programa sin cambiar lo que hacen.
 *
 *   gcc -O2 -shared -fPIC grabar.c -o grabar.so
 *   GRABAR_EN=/ruta/salida LD_PRELOAD=./grabar.so programa
 *
 * Cada proceso escribe en su propio archivo, <salida>.<pid>: una línea por operación, «+ tamaño dirección»
 * al pedir y «- dirección» al liberar. Un realloc que mueve o agranda el bloque son dos líneas.
 */
#define _GNU_SOURCE
#include <fcntl.h>
#include <stddef.h>
#include <stdlib.h>
#include <unistd.h>

extern void *__libc_malloc(size_t);
extern void *__libc_calloc(size_t, size_t);
extern void *__libc_realloc(void *, size_t);
extern void __libc_free(void *);

static int salida = -1;
static char bufer[1 << 16];
static size_t usado;

static void vaciar(void) {
  if (salida >= 0 && usado > 0 && write(salida, bufer, usado) < 0) salida = -1;
  usado = 0;
}

static void poner(char c) { bufer[usado++] = c; }

static void numero(unsigned long valor, unsigned base) {
  char cifras[24];
  int cuantas = 0;
  do {
    cifras[cuantas++] = "0123456789abcdef"[valor % base];
    valor /= base;
  } while (valor > 0);
  while (cuantas > 0) poner(cifras[--cuantas]);
}

static void apuntar(char que, size_t bytes, void *donde) {
  if (salida < 0 || donde == NULL) return;
  if (usado > sizeof bufer - 128) vaciar();
  poner(que);
  poner(' ');
  if (que == '+') {
    numero(bytes, 10);
    poner(' ');
  }
  numero((unsigned long)donde, 16);
  poner('\n');
}

__attribute__((constructor)) static void empezar(void) {
  const char *ruta = getenv("GRABAR_EN");
  if (ruta == NULL) return;
  char nombre[4096];
  size_t n = 0;
  while (ruta[n] != '\0' && n < sizeof nombre - 32) {
    nombre[n] = ruta[n];
    n++;
  }
  nombre[n++] = '.';
  char pid[16];
  int cuantas = 0;
  for (long p = getpid(); p > 0; p /= 10) pid[cuantas++] = (char)('0' + p % 10);
  while (cuantas > 0) nombre[n++] = pid[--cuantas];
  nombre[n] = '\0';
  salida = open(nombre, O_WRONLY | O_CREAT | O_TRUNC | O_CLOEXEC, 0600);
}

__attribute__((destructor)) static void acabar(void) { vaciar(); }

void *malloc(size_t bytes) {
  void *p = __libc_malloc(bytes);
  apuntar('+', bytes, p);
  return p;
}

void *calloc(size_t cuantos, size_t bytes) {
  void *p = __libc_calloc(cuantos, bytes);
  apuntar('+', cuantos * bytes, p);
  return p;
}

void *realloc(void *viejo, size_t bytes) {
  apuntar('-', 0, viejo);
  void *p = __libc_realloc(viejo, bytes);
  apuntar('+', bytes, p);
  return p;
}

void free(void *p) {
  apuntar('-', 0, p);
  __libc_free(p);
}
