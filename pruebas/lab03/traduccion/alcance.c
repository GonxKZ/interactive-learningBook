/*
 * Cuánto tarda una lectura según cuántas páginas se tocan: los saltos dicen cuántas caben en la TLB.
 *
 * Recorre una lista enlazada con un solo elemento por página, en orden aleatorio, para que cada lectura
 * espere a la anterior y no se pueda adivinar la siguiente. La misma lista, en las mismas direcciones, se
 * mide dos veces: con páginas de 4 KiB y con páginas de 2 MiB. Las cachés de datos ven lo mismo en los dos
 * casos, así que la diferencia es lo que cuesta traducir.
 *
 * Zen 4 guarda en una sola entrada cuatro páginas seguidas si también lo están en la RAM (guía de
 * optimización, §2.7). Para que no ayude, se toca una página de cada cuatro, y se va cambiando cuál para
 * que se repartan por toda la TLB.
 *
 * Se queda en 384 páginas, que con una línea de 64 bytes en cada una caben de sobra en la L1 de datos: así no
 * se mezcla lo que tarda en llegar el dato.
 *
 *   gcc -O2 -Wall -Wextra -o alcance alcance.c && flock /tmp/estratos-cpu.lock ./alcance > alcance.csv
 *
 * Escribe «páginas,ns con 4 KiB,ns con 2 MiB». Cada número es el menor de REPETICIONES medidas.
 */
#define _GNU_SOURCE
#include <sched.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>

#define PAGINA 4096ul
#define GRANDE (2ul << 20)
#define MAXIMO 384ul
#define REPETICIONES 100
#define LECTURAS (1ul << 18)

static const unsigned CUANTAS[] = {8, 16, 32, 48, 56, 64, 68, 70, 72, 74, 76, 80, 88, 96, 128, 192, 256, 384};
#define MEDIDAS (sizeof CUANTAS / sizeof *CUANTAS)

static void **elemento(char *zona, uint64_t i) {
  uint64_t pagina = 4 * i + (i >> 5 & 3);
  return (void **)(zona + pagina * PAGINA + i % 64 * 64);
}

static uint64_t azar = 20261216;
static uint64_t tirar(void) {
  uint64_t z = (azar += 0x9e3779b97f4a7c15ull);
  z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ull;
  z = (z ^ (z >> 27)) * 0x94d049bb133111ebull;
  return z ^ (z >> 31);
}

static char *reservar(int consejo) {
  size_t mide = 4 * MAXIMO * PAGINA;
  char *zona = mmap(NULL, mide + GRANDE, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
  if (zona == MAP_FAILED) return perror("mmap"), exit(1), NULL;
  zona = (char *)(((uintptr_t)zona + GRANDE - 1) & ~(GRANDE - 1));
  if (madvise(zona, mide, consejo)) return perror("madvise"), exit(1), NULL;
  for (uint64_t i = 0; i < MAXIMO; i++) *elemento(zona, i) = zona;
  return zona;
}

/* Un solo ciclo que pasa por las `n` páginas (algoritmo de Sattolo). */
static void enlazar(char *zona, const unsigned *orden, unsigned n) {
  for (unsigned i = 0; i < n; i++) *elemento(zona, orden[i]) = elemento(zona, orden[(i + 1) % n]);
}

static double medir(char *zona, unsigned n) {
  void **p = elemento(zona, 0);
  for (unsigned i = 0; i < 4 * n; i++) p = *p;
  struct timespec a, b;
  clock_gettime(CLOCK_MONOTONIC, &a);
  for (uint64_t i = 0; i < LECTURAS / 8; i++) {
    p = *p, p = *p, p = *p, p = *p;
    p = *p, p = *p, p = *p, p = *p;
  }
  clock_gettime(CLOCK_MONOTONIC, &b);
  __asm__ volatile("" : : "r"(p));
  return ((b.tv_sec - a.tv_sec) * 1e9 + (b.tv_nsec - a.tv_nsec)) / LECTURAS;
}

int main(void) {
  cpu_set_t uno;
  CPU_ZERO(&uno);
  CPU_SET(sched_getcpu(), &uno);
  sched_setaffinity(0, sizeof uno, &uno);
  char *zonas[2] = {reservar(MADV_NOHUGEPAGE), reservar(MADV_HUGEPAGE)};
  static unsigned orden[MAXIMO];
  static double mejor[MEDIDAS][2];
  for (int vez = 0; vez < REPETICIONES; vez++)
    for (unsigned m = 0; m < MEDIDAS; m++) {
      unsigned n = CUANTAS[m];
      for (unsigned i = 0; i < n; i++) orden[i] = i;
      for (unsigned i = n - 1; i > 0; i--) {
        unsigned j = tirar() % i, t = orden[i];
        orden[i] = orden[j], orden[j] = t;
      }
      for (int z = 0; z < 2; z++) {
        enlazar(zonas[z], orden, n);
        double ns = medir(zonas[z], n);
        if (vez == 0 || ns < mejor[m][z]) mejor[m][z] = ns;
      }
    }
  puts("paginas,ns_con_4_kib,ns_con_2_mib");
  for (unsigned m = 0; m < MEDIDAS; m++) printf("%u,%.3f,%.3f\n", CUANTAS[m], mejor[m][0], mejor[m][1]);
  return 0;
}
