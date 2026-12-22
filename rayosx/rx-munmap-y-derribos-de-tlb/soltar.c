#include <sys/mman.h>

void usar_y_soltar(char *p) {
    p[0] = 1;
    munmap(p, 4096);
}
