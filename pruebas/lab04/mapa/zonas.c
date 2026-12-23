/*
 * Tiene algo en cada zona de un proceso y dice en qué orden están, de la dirección más baja a la más alta,
 * con los permisos que da /proc/self/maps a cada una. También cuenta cuántas veces está una variable de hilo.
 * De este mismo ejecutable se mira con `readelf` qué secciones lleva cada segmento.
 */
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int con_valor = 1;
int sin_valor;
const int constante = 5;
const char *const nombre = "hola";
_Thread_local int de_hilo = 7;
_Thread_local int de_hilo_sin_valor;
extern const char __ehdr_start;

struct zona {
  const char *nombre;
  uintptr_t direccion;
};
static struct zona zonas[16];
static int cuantas;
static pthread_barrier_t juntos;

static void apuntar(const char *nombre_de_zona, const void *direccion) {
  zonas[cuantas++] = (struct zona){nombre_de_zona, (uintptr_t)direccion};
}
static void *hilo(void *sitio) {
  int local = 0;
  ((uintptr_t *)sitio)[0] = (uintptr_t)&local;
  ((uintptr_t *)sitio)[1] = (uintptr_t)&de_hilo;
  ((uintptr_t *)sitio)[2] = (uintptr_t)de_hilo;
  de_hilo = 100;
  pthread_barrier_wait(&juntos);
  return NULL;
}
static int comparar(const void *una, const void *otra) {
  uintptr_t a = ((const struct zona *)una)->direccion, b = ((const struct zona *)otra)->direccion;
  return (a > b) - (a < b);
}
static void permisos(uintptr_t direccion, char *salida) {
  char linea[512];
  FILE *mapa = fopen("/proc/self/maps", "r");
  strcpy(salida, "----");
  while (fgets(linea, sizeof linea, mapa) != NULL) {
    unsigned long desde, hasta;
    char suyos[8];
    if (sscanf(linea, "%lx-%lx %7s", &desde, &hasta, suyos) == 3 && direccion >= desde && direccion < hasta) strcpy(salida, suyos);
  }
  fclose(mapa);
}

int main(void) {
  int local = 0;
  uintptr_t del_hilo[2][3];
  pthread_t hilos[2];
  apuntar("cabeceras", &__ehdr_start);
  apuntar("text", (const void *)(uintptr_t)main);
  apuntar("rodata", &constante);
  apuntar("data-rel-ro", &nombre);
  apuntar("data", &con_valor);
  apuntar("bss", &sin_valor);
  apuntar("monton", malloc(16));
  apuntar("pila", &local);
  pthread_barrier_init(&juntos, NULL, 3);
  for (int i = 0; i < 2; i++) pthread_create(&hilos[i], NULL, hilo, del_hilo[i]);
  pthread_barrier_wait(&juntos);
  apuntar("pila-de-un-hilo", (const void *)del_hilo[0][0]);
  apuntar("variable-de-un-hilo", (const void *)del_hilo[0][1]);
  qsort(zonas, (size_t)cuantas, sizeof zonas[0], comparar);
  for (int i = 0; i < cuantas; i++) {
    char suyos[8];
    permisos(zonas[i].direccion, suyos);
    printf("%s:%.3s ", zonas[i].nombre, suyos);
  }
  printf("copias=%d iniciales=%d,%d principal=%d\n", 1 + (del_hilo[0][1] != (uintptr_t)&de_hilo) + (del_hilo[1][1] != (uintptr_t)&de_hilo && del_hilo[1][1] != del_hilo[0][1]), (int)del_hilo[0][2], (int)del_hilo[1][2], de_hilo);
  return 0;
}
