#include <stdio.h>
#include <stdlib.h>

void apuntar(int codigo) {
    char *nota = malloc(100);
    if (nota == nullptr) return;
    snprintf(nota, 100, "recado %d", codigo);
    puts(nota);
}

int main(void) {
    for (int i = 1; i <= 3; i++) apuntar(i);
}
