#include <stdio.h>
#include <string.h>
#include <sys/mman.h>

int main(void) {
    unsigned char ordenes[] = {0x8d, 0x04, 0x3f, 0xc3};
    unsigned char *pagina = mmap(NULL, 4096, PROT_READ | PROT_WRITE,
                                 MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (pagina == MAP_FAILED)
        return 1;
    memcpy(pagina, ordenes, sizeof ordenes);

    if (mprotect(pagina, 4096, PROT_READ | PROT_EXEC) != 0)
        return 1;
    int (*funcion)(int) = (int (*)(int))pagina;
    printf("con 21 devuelve %d\n", funcion(21));
    return 0;
}
