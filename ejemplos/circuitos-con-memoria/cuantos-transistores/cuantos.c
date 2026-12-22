#include <stdio.h>
#include <unistd.h>

void cuenta(const char *nombre, long bytes) {
    printf("%s: %9ld bytes, %10ld transistores en celdas\n", nombre, bytes, bytes * 8 * 6);
}

int main(void) {
    cuenta("L1 de datos", sysconf(_SC_LEVEL1_DCACHE_SIZE));
    cuenta("L2         ", sysconf(_SC_LEVEL2_CACHE_SIZE));
    cuenta("L3         ", sysconf(_SC_LEVEL3_CACHE_SIZE));
    return 0;
}
