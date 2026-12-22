// Lo que cuesta una barrera cuando nadie más usa las variables. En veces y no en nanosegundos, para que no
// dependa de los gigahercios a los que vaya el procesador en ese momento.
#define _GNU_SOURCE
#include <sched.h>
#include <stdatomic.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

constexpr int PASADAS = 2'000;
constexpr int TANDAS = 2'001;

alignas(64) static atomic_int x;
alignas(64) static atomic_int y;

// region: maneras
static void sin_barrera(void) {
  atomic_store_explicit(&x, 1, memory_order_relaxed);
  (void)atomic_load_explicit(&y, memory_order_relaxed);
}

static void la_de_c(void) {
  atomic_store_explicit(&x, 1, memory_order_relaxed);
  atomic_thread_fence(memory_order_seq_cst);
  (void)atomic_load_explicit(&y, memory_order_relaxed);
}

static void con_mfence(void) {
  atomic_store_explicit(&x, 1, memory_order_relaxed);
  __builtin_ia32_mfence();
  (void)atomic_load_explicit(&y, memory_order_relaxed);
}

static void escritura_seq_cst(void) {
  atomic_store_explicit(&x, 1, memory_order_seq_cst);
  (void)atomic_load_explicit(&y, memory_order_relaxed);
}
// endregion

static double ahora(void) {
  struct timespec t;
  timespec_get(&t, TIME_UTC);
  return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

static int comparar(void const *a, void const *b) {
  double const *p = a;
  double const *q = b;
  return (*p > *q) - (*p < *q);
}

/// Nanosegundos por pasada: la mediana de muchas tandas cortas, para que no cuenten las que el sistema interrumpe.
static double medir(void (*manera)(void)) {
  static double tandas[TANDAS];
  for (int t = 0; t < TANDAS; t++) {
    double const antes = ahora();
    for (int i = 0; i < PASADAS; i++) manera();
    tandas[t] = (ahora() - antes) / PASADAS;
  }
  qsort(tandas, TANDAS, sizeof tandas[0], comparar);
  return tandas[TANDAS / 2];
}

int main(void) {
  cpu_set_t solo;
  CPU_ZERO(&solo);
  CPU_SET(2, &solo);
  sched_setaffinity(0, sizeof solo, &solo);
  double const nada = medir(sin_barrera);
  puts("                     veces lo que tarda sin barrera");
  printf("atomic_thread_fence  %6.1f\n", medir(la_de_c) / nada);
  printf("mfence               %6.1f\n", medir(con_mfence) / nada);
  printf("escritura seq_cst    %6.1f\n", medir(escritura_seq_cst) / nada);
}
