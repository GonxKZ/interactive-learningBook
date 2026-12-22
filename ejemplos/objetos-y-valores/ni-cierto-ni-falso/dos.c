#include <stdio.h>
#include <string.h>

int main(void) {
    unsigned char byte = 2;
    bool parada;
    memcpy(&parada, &byte, sizeof parada);

    printf("¿parada?\n");
    if (parada == true) {
        printf("sí\n");
    }
    if (parada == false) {
        printf("no\n");
    }
    printf("como número: %d\n", parada);
}
