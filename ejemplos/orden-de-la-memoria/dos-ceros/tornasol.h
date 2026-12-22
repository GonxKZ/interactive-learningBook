// Repite una prueba de dos hilos y cuenta cuántas veces sale cada resultado.
//
// Cada hilo tiene su núcleo. En cada ronda se reúnen, hacen su parte a la vez, se reúnen otra vez y el hilo 0 apunta lo
// que ha leído cada uno. Entre la salida y la parte, cada hilo pierde un rato distinto en cada ronda, para probar
// muchas maneras de coincidir.
#pragma once
#define _GNU_SOURCE
#include <pthread.h>
#include <sched.h>
#include <stdatomic.h>
#include <stdio.h>
#include <stdlib.h>

constexpr int RONDAS = 2'000'000;

// Lo que lee cada hilo. Cada una en su línea, para que ninguna estorbe a otra.
alignas(64) static int r1;
alignas(64) static int r2;
alignas(64) static int r3;
alignas(64) static int r4;

/// Deja las variables de la prueba a cero. La escribe cada programa.
static void limpiar(void);

typedef void parte(void);

typedef struct {
  parte *la_suya;
  int nucleo;
} hilo;

alignas(64) static atomic_int llegadas;
alignas(64) static int veces[2][2][2][2];

/// Espera a que hayan llegado los dos a la cita número `cita`.
static void reunirse(int cita) {
  atomic_fetch_add(&llegadas, 1);
  while (atomic_load(&llegadas) < 2 * cita) {
  }
}

static void perder_un_rato(unsigned vueltas) {
  for (unsigned volatile i = 0; i < vueltas; i++) {
  }
}

// region: rondas
static void *rondas(void *arg) {
  hilo const *yo = arg;
  cpu_set_t solo;
  CPU_ZERO(&solo);
  CPU_SET(yo->nucleo, &solo);
  pthread_setaffinity_np(pthread_self(), sizeof solo, &solo);
  unsigned azar = (unsigned)yo->nucleo;

  for (int ronda = 0; ronda < RONDAS; ronda++) {
    azar = azar * 1664525 + 1013904223;
    reunirse(3 * ronda + 1);
    perder_un_rato(azar >> 27);
    yo->la_suya();
    reunirse(3 * ronda + 2);
    if (yo->nucleo == 2) {
      veces[r1][r2][r3][r4]++;
      limpiar();
    }
    reunirse(3 * ronda + 3);
  }
  return nullptr;
}
// endregion

/// Ejecuta la prueba, escribe los resultados que han salido y señala el que se busca.
static void probar(parte *parte_0, parte *parte_1, int lecturas, int const buscado[]) {
  hilo hilos[] = {{parte_0, 2}, {parte_1, 4}};
  pthread_t otro;
  if (pthread_create(&otro, nullptr, rondas, &hilos[1]) != 0) exit(1);
  rondas(&hilos[0]);
  pthread_join(otro, nullptr);

  for (int i = 1; i <= lecturas; i++) printf("r%d ", i);
  printf("    rondas\n");
  int buscadas = 0;
  for (int i = 0; i < 1 << lecturas; i++) {
    int r[4] = {};
    bool es_el_buscado = true;
    for (int k = 0; k < lecturas; k++) {
      r[k] = i >> (lecturas - 1 - k) & 1;
      es_el_buscado = es_el_buscado && r[k] == buscado[k];
    }
    int const cuantas = veces[r[0]][r[1]][r[2]][r[3]];
    if (es_el_buscado) buscadas = cuantas;
    if (cuantas == 0 && !es_el_buscado) continue;
    for (int k = 0; k < lecturas; k++) printf(" %d ", r[k]);
    printf("%10d%s\n", cuantas, es_el_buscado ? "  <-" : "");
  }
  if (buscadas > 0)
    printf("ha salido en 1 de cada %d rondas\n", (RONDAS + buscadas / 2) / buscadas);
  else
    printf("no ha salido en ninguna\n");
}
