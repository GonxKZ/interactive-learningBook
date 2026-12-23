#include <stdio.h>
#include <string.h>
#include <sys/mman.h>

int main(void) {
    // mov eax, 42 y ret
    const unsigned char bytes[] = {0xb8, 42, 0, 0, 0, 0xc3};

    unsigned char *pagina = mmap(nullptr, 4096, PROT_READ | PROT_WRITE,
                                 MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    memcpy(pagina, bytes, sizeof bytes);
    mprotect(pagina, 4096, PROT_READ | PROT_EXEC);

    int (*funcion)(void) = (int (*)(void))pagina;
    printf("la función nueva devuelve %d\n", funcion());
    fflush(stdout);

    pagina[1] = 43; // y ahora que devuelva 43
    printf("y ahora, %d\n", funcion());
}
