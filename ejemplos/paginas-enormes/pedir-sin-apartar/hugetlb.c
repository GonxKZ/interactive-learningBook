#include <stdio.h>
#include <sys/mman.h>

#define ENORME (2UL * 1024 * 1024)

int main(void) {
    char *p = mmap(NULL, ENORME, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS | MAP_HUGETLB, -1, 0);
    if (p == MAP_FAILED) {
        perror("mmap con MAP_HUGETLB");
        return 1;
    }
    p[0] = 1;
    puts("tengo una página de 2 MiB");
}
