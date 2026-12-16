#define _GNU_SOURCE
#include <pthread.h>
#include <sched.h>
#include <stdint.h>
#include <stdio.h>
#include <time.h>

/* Dos contadores en la misma línea de 64 bytes (compartición falsa). */
struct Juntos {
  volatile uint64_t a;
  volatile uint64_t b;
} __attribute__((aligned(64)));

/* Dos contadores separados por 56 bytes de relleno (dos líneas de 64 bytes). */
struct Separados {
  volatile uint64_t a;
  unsigned char relleno[56];
  volatile uint64_t b;
} __attribute__((aligned(64)));

struct Tarea {
  volatile uint64_t *contador;
  uint64_t iteraciones;
  int nucleo;
};

static void *trabajar(void *arg) {
  struct Tarea *t = (struct Tarea *)arg;
  cpu_set_t conjunto;
  CPU_ZERO(&conjunto);
  CPU_SET(t->nucleo, &conjunto);
  pthread_setaffinity_np(pthread_self(), sizeof(conjunto), &conjunto);
  for (uint64_t i = 0; i < t->iteraciones; i++) {
    (*t->contador)++;
  }
  return NULL;
}

static double medir(volatile uint64_t *a, volatile uint64_t *b, uint64_t iteraciones) {
  *a = 0;
  *b = 0;
  struct Tarea t0 = {a, iteraciones, 0};
  struct Tarea t1 = {b, iteraciones, 2};
  pthread_t h0, h1;
  struct timespec inicio, fin;
  clock_gettime(CLOCK_MONOTONIC, &inicio);
  pthread_create(&h0, NULL, trabajar, &t0);
  pthread_create(&h1, NULL, trabajar, &t1);
  pthread_join(h0, NULL);
  pthread_join(h1, NULL);
  clock_gettime(CLOCK_MONOTONIC, &fin);
  return (double)(fin.tv_sec - inicio.tv_sec) * 1000.0 +
         (double)(fin.tv_nsec - inicio.tv_nsec) / 1e6;
}

int main(void) {
  static struct Juntos juntos;
  static struct Separados separados;
  const uint64_t iteraciones = 50000000ULL;
  /* Calentamiento corto para estabilizar frecuencia. */
  medir(&juntos.a, &juntos.b, 2000000ULL);
  medir(&separados.a, &separados.b, 2000000ULL);

  for (int ronda = 0; ronda < 3; ronda++) {
    double ms_juntos = medir(&juntos.a, &juntos.b, iteraciones);
    double ms_separados = medir(&separados.a, &separados.b, iteraciones);
    printf("ronda=%d juntos_ms=%.3f separados_ms=%.3f a=%llu b=%llu\n",
           ronda + 1,
           ms_juntos,
           ms_separados,
           (unsigned long long)juntos.a,
           (unsigned long long)separados.b);
  }
  return 0;
}
