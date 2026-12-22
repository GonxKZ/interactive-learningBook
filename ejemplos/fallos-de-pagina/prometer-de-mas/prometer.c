#include <stdio.h>
#include <sys/mman.h>

// Pide memoria sin tocarla. Dice si el núcleo la ha concedido.
static int pedir(long gib) {
    return mmap(NULL, gib << 30, PROT_READ | PROT_WRITE,
                MAP_PRIVATE | MAP_ANONYMOUS, -1, 0) != MAP_FAILED;
}

int main(void) {
    printf("40 GiB de una vez: %s\n", pedir(40) ? "concedidos" : "denegados");

    long suma = 0;
    for (int i = 0; i < 20; i++)
        if (pedir(10)) suma += 10;
    printf("de 10 en 10 GiB: %ld GiB concedidos\n", suma);
}
