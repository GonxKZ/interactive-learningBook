#include <stdint.h>
#include <stdio.h>

static uintptr_t primera;

void bajar(int nivel) {
    char marca = 'a' + nivel;
    uintptr_t sitio = (uintptr_t)&marca;
    if (nivel == 0) primera = sitio;
    if (nivel < 3) bajar(nivel + 1);
    printf("nivel %d: marca = '%c', %d bytes por debajo de la primera\n",
           nivel, marca, (int)(primera - sitio));
}

int main(void) { bajar(0); }
