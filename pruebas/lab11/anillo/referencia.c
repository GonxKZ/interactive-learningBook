/*
 * A qué servidor manda cada clave libmemcached, el cliente de memcached que usan en producción
 * programas de todo tipo. No abre ninguna conexión: memcached_generate_hash solo hace la cuenta.
 *
 * Lee un caso por línea:
 *     <anillo|resto> <primera clave> <cuántas> <servidor> <servidor> ...
 * y escribe una línea por caso, con el índice del servidor de cada clave «foto-N» separado por espacios.
 *
 * «anillo» es MEMCACHED_DISTRIBUTION_CONSISTENT: cien puntos por servidor, uno por resumen MD5.
 * «resto» es MEMCACHED_DISTRIBUTION_MODULA: el resumen de la clave entre el número de servidores.
 */
#include <libmemcached/memcached.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
  static char linea[8192];
  if (strcmp(memcached_lib_version(), LIBMEMCACHED_VERSION_STRING) != 0) return 2;
  printf("%s\n", memcached_lib_version());
  while (fgets(linea, sizeof linea, stdin) != NULL) {
    char *modo = strtok(linea, " \n");
    char *primera = strtok(NULL, " \n");
    char *cuantas = strtok(NULL, " \n");
    if (modo == NULL || primera == NULL || cuantas == NULL) return 3;
    memcached_st *memc = memcached_create(NULL);
    memcached_behavior_set(memc, MEMCACHED_BEHAVIOR_HASH, MEMCACHED_HASH_MD5);
    memcached_behavior_set(memc, MEMCACHED_BEHAVIOR_DISTRIBUTION,
                           strcmp(modo, "anillo") == 0 ? MEMCACHED_DISTRIBUTION_CONSISTENT
                                                       : MEMCACHED_DISTRIBUTION_MODULA);
    for (char *nombre = strtok(NULL, " \n"); nombre != NULL; nombre = strtok(NULL, " \n"))
      if (memcached_server_add(memc, nombre, MEMCACHED_DEFAULT_PORT) != MEMCACHED_SUCCESS) return 4;
    unsigned long desde = strtoul(primera, NULL, 10);
    unsigned long total = strtoul(cuantas, NULL, 10);
    for (unsigned long n = desde; n < desde + total; ++n) {
      char clave[64];
      int largo = snprintf(clave, sizeof clave, "foto-%lu", n);
      printf(n == desde ? "%u" : " %u", memcached_generate_hash(memc, clave, (size_t) largo));
    }
    printf("\n");
    memcached_free(memc);
  }
  return 0;
}
