#include <stdio.h>
#include <sys/mman.h>

int main(void) {
    char *zona = mmap(NULL, 2 * 4096, PROT_READ | PROT_WRITE,
                      MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    mprotect(zona + 4096, 4096, PROT_NONE);          // la segunda página, prohibida

    for (int i = 0; i < 5000; i++) {
        if (i % 1024 == 0 || i == 4095) fprintf(stderr, "voy por el byte %d\n", i);
        zona[i] = 'x';
    }
    fprintf(stderr, "no se ha enterado nadie\n");
}
