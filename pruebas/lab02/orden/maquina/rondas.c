/*
 * Ejecuta millones de veces un programa diminuto en varios hilos y cuenta en qué acaba cada una.
 *
 * El programa llega en `programa.h`, que escribe `generar.ts` a partir de las escenas del laboratorio: cada hilo
 * es un trozo de ensamblador, así que el compilador no puede cambiar el orden de nada. Aquí solo se sincronizan
 * los hilos. En cada ronda, el hilo 0 pone las variables a 0 y da la salida; cada uno espera un rato distinto,
 * hace lo suyo y avisa. No se mide ningún tiempo.
 *
 *   rondas <cuántas> <núcleo de cada hilo>...
 */
#define _GNU_SOURCE
#include <pthread.h>
#include <sched.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Cada variable va en su línea, y lejos de la siguiente para que no se traigan a pares. */
typedef struct {
  alignas(128) uint32_t valor;
} Celda;

#include "programa.h"

/* Un final es un número en base 4, con un dígito por registro y por variable que se mira al acabar. */
enum { BASE = 4, FINALES = 4096, ESPERA_AL_AZAR = 256, VUELTAS_ANTES_DE_CEDER = 4096 };

static Celda variables[VARIABLES];
static alignas(128) _Atomic uint64_t salida;
static struct {
  alignas(128) _Atomic uint64_t hecha;
  uint32_t registros[REGISTROS + 1];
} hilos[HILOS];
static uint64_t cuantas, cuentas[FINALES];

static void esperar(_Atomic uint64_t *donde, uint64_t ronda) {
  for (unsigned vueltas = 1; atomic_load_explicit(donde, memory_order_acquire) < ronda; vueltas++) {
    if (vueltas % VUELTAS_ANTES_DE_CEDER == 0) sched_yield();
    else __builtin_ia32_pause();
  }
}

static uint32_t azar(uint32_t *semilla) {
  *semilla ^= *semilla << 13;
  *semilla ^= *semilla >> 17;
  *semilla ^= *semilla << 5;
  return *semilla;
}

static void apuntar(void) {
  uint32_t final = 0;
  for (int h = 0; h < HILOS; h++)
    for (int r = 0; r < registros_de[h]; r++) final = final * BASE + hilos[h].registros[r];
  for (int i = 0; i < AL_FINAL; i++) final = final * BASE + variables[al_final[i]].valor;
  cuentas[final]++;
}

static void *correr(void *dato) {
  int yo = (int)(intptr_t)dato;
  uint32_t semilla = 2463534242u + 7919u * (uint32_t)yo;
  for (uint64_t ronda = 1; ronda <= cuantas; ronda++) {
    if (yo == 0) {
      for (int v = 0; v < VARIABLES; v++) variables[v].valor = 0;
      atomic_store_explicit(&salida, ronda, memory_order_release);
    } else {
      esperar(&salida, ronda);
    }
    for (uint32_t n = azar(&semilla) % ESPERA_AL_AZAR; n > 0; n--) __asm__ volatile("");
    programa[yo](variables, hilos[yo].registros);
    if (yo != 0) {
      atomic_store_explicit(&hilos[yo].hecha, ronda, memory_order_release);
      continue;
    }
    __builtin_ia32_mfence();
    for (int h = 1; h < HILOS; h++) esperar(&hilos[h].hecha, ronda);
    apuntar();
  }
  return nullptr;
}

int main(int argc, char **argv) {
  if (argc != 2 + HILOS) return 64;
  cuantas = strtoull(argv[1], nullptr, 10);
  pthread_t suyos[HILOS];
  for (int h = 0; h < HILOS; h++) {
    pthread_attr_t atributos;
    cpu_set_t donde;
    CPU_ZERO(&donde);
    CPU_SET(atoi(argv[2 + h]), &donde);
    pthread_attr_init(&atributos);
    if (pthread_attr_setaffinity_np(&atributos, sizeof donde, &donde) != 0) return 1;
    if (pthread_create(&suyos[h], &atributos, correr, (void *)(intptr_t)h) != 0) return 1;
  }
  for (int h = 0; h < HILOS; h++) pthread_join(suyos[h], nullptr);
  const char *coma = "";
  printf("[");
  for (int f = 0; f < FINALES; f++) {
    if (cuentas[f] == 0) continue;
    printf("%s[%d,%lu]", coma, f, cuentas[f]);
    coma = ",";
  }
  printf("]\n");
  return 0;
}
