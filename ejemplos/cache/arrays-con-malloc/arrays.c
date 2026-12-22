#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    for (int i = 0; i < 6; i++) {
        float *array = malloc(1024 * 1024);
        if (array == NULL) return 1;
        uintptr_t direccion = (uintptr_t)array;
        printf("array %d: conjunto %2ju, byte %ju de la línea\n", i, direccion / 64 % 64, direccion % 64);
    }
}
