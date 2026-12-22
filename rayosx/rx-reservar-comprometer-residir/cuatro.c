#include <stddef.h>
#include <sys/mman.h>

enum { UN_MIB = 1 << 20 };

void cuatro_pasos(void) {
    char *p = mmap(NULL, UN_MIB, PROT_NONE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    mprotect(p, UN_MIB, PROT_READ | PROT_WRITE);
    p[0] = 1;
    madvise(p, UN_MIB, MADV_DONTNEED);
}
