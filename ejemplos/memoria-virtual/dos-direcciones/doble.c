#define _GNU_SOURCE
#include <stdio.h>
#include <sys/mman.h>
#include <unistd.h>

int main(void) {
    int fd = memfd_create("un marco", 0);
    ftruncate(fd, 4096);
    int *p = mmap(NULL, 4096, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);
    int *q = mmap(NULL, 4096, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);
    *p = 7;
    printf("p = %p, *p = %d\n", (void *)p, *p);
    printf("q = %p, *q = %d\n", (void *)q, *q);
    return 0;
}
