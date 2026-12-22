// clock_gettime y CLOCK_MONOTONIC no son de C: los define POSIX.
#include <stdio.h>
#include <time.h>

int main(void) {
  struct timespec ahora;
  int r = clock_gettime(CLOCK_MONOTONIC, &ahora);
  printf("clock_gettime devolvio %d\n", r);
  return 0;
}
