#include <stdio.h>
#include <sys/mman.h>

int main(void) {
    char *p = mmap(NULL, 4096, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    p[0] = 'A';
    fprintf(stderr, "antes de munmap:   %c\n", p[0]);
    munmap(p, 4096);
    fprintf(stderr, "después de munmap: %c\n", p[0]);
}
