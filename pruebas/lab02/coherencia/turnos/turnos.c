/*
 * Dos hilos suman uno a su contador, sin parar. Cuántas veces se quitan la línea.
 *
 * Los dos contadores son las dos mitades de una palabra de 8 bytes, y cada hilo suma en la suya con una sola
 * instrucción `lock xadd` sobre la palabra entera. Esa instrucción devuelve lo que había, así que cada hilo ve
 * cuánto ha sumado el otro sin leer nada más. Si ha cambiado desde su suma anterior, la línea ha tenido que ir
 * al otro núcleo y volver: el otro no puede escribir en ella sin quedársela. Además, la suma de las dos mitades
 * es el puesto que ocupa cada suma en la fila de todas, y con eso se reconstruye quién sumó en cada momento.
 *
 * No se mide ningún tiempo. Solo se mira el trozo de la fila en el que están sumando los dos, desde la primera
 * suma del que empieza más tarde hasta la última del que acaba antes. Escribe un JSON con las sumas de ese trozo,
 * las veces que la línea cambia de núcleo, cuántas rachas hay de cada largo y las primeras de ellas, por orden.
 * Una racha son las sumas seguidas de un mismo hilo.
 *
 *   turnos <núcleo> <otro núcleo> <sumas por hilo> <juntos|separados>
 */
#define _GNU_SOURCE
#include <pthread.h>
#include <sched.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { MUESTRA = 200, LARGOS = 5 };

static alignas(64) _Atomic uint64_t palabras[16];
static _Atomic int preparados;
static uint64_t cuantas;
static int separados;
/* Quién hizo cada una de las primeras sumas de la fila. */
static uint8_t *fila;

typedef struct {
  int hilo, nucleo;
  uint64_t cambios, ajenas;
} Trabajo;

static void *sumar(void *dato) {
  Trabajo *t = dato;
  cpu_set_t donde;
  CPU_ZERO(&donde);
  CPU_SET(t->nucleo, &donde);
  if (pthread_setaffinity_np(pthread_self(), sizeof donde, &donde) != 0) exit(1);
  _Atomic uint64_t *suya = &palabras[separados ? 8 * t->hilo : 0];
  const uint64_t uno = t->hilo == 0 ? 1 : (uint64_t)1 << 32;
  uint64_t vistas = 0, cambios = 0;
  atomic_fetch_add(&preparados, 1);
  while (atomic_load(&preparados) < 2) __builtin_ia32_pause();
  for (uint64_t i = 0; i < cuantas; i++) {
    uint64_t habia = atomic_fetch_add(suya, uno);
    uint64_t otras = t->hilo == 0 ? habia >> 32 : habia & UINT32_MAX;
    if (otras != vistas) cambios++;
    vistas = otras;
    if (!separados) fila[i + otras] = (uint8_t)t->hilo;
  }
  t->cambios = cambios;
  t->ajenas = vistas;
  return nullptr;
}

int main(int argc, char **argv) {
  if (argc != 5) return 64;
  cuantas = strtoull(argv[3], nullptr, 10);
  separados = strcmp(argv[4], "separados") == 0;
  fila = calloc(2 * cuantas, 1);
  if (fila == nullptr) return 1;
  Trabajo trabajos[2] = {{.hilo = 0, .nucleo = atoi(argv[1])}, {.hilo = 1, .nucleo = atoi(argv[2])}};
  pthread_t hilos[2];
  for (int i = 0; i < 2; i++)
    if (pthread_create(&hilos[i], nullptr, sumar, &trabajos[i]) != 0) return 1;
  for (int i = 0; i < 2; i++) pthread_join(hilos[i], nullptr);

  if (separados) {
    printf("{\"sumas\":%lu,\"cambios\":%lu,\"rachas\":[],\"muestra\":[]}\n", 2 * cuantas,
           trabajos[0].cambios + trabajos[1].cambios);
    return 0;
  }
  uint64_t principio = 0, fin = 2 * cuantas;
  while (fila[principio] == fila[0]) principio++;
  while (fila[fin - 1] == fila[2 * cuantas - 1]) fin--;
  /* rachas[k]: las que tienen k + 1 sumas; en la última, las que tienen esas o más. */
  uint64_t rachas[LARGOS] = {0}, muestra[MUESTRA], cuantasRachas = 0;
  for (uint64_t puesto = principio; puesto < fin;) {
    uint64_t desde = puesto;
    while (puesto < fin && fila[puesto] == fila[desde]) puesto++;
    uint64_t largo = puesto - desde;
    rachas[(largo < LARGOS ? largo : LARGOS) - 1]++;
    if (cuantasRachas < MUESTRA) muestra[cuantasRachas] = largo;
    cuantasRachas++;
  }
  printf("{\"sumas\":%lu,\"cambios\":%lu,\"rachas\":[", fin > principio ? fin - principio : 0, cuantasRachas);
  for (int i = 0; i < LARGOS; i++) printf("%s%lu", i == 0 ? "" : ",", rachas[i]);
  printf("],\"muestra\":[");
  for (uint64_t i = 0; i < cuantasRachas && i < MUESTRA; i++) printf("%s%lu", i == 0 ? "" : ",", muestra[i]);
  printf("]}\n");
  return 0;
}
