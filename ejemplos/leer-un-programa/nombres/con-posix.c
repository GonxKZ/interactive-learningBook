// Lo mismo, pidiendo a la biblioteca los nombres de POSIX antes de cualquier #include.
#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <time.h>

int main(void) {
  struct timespec ahora;
  int r = clock_gettime(CLOCK_MONOTONIC, &ahora);
  printf("clock_gettime devolvio %d\n", r);
  return 0;
}
