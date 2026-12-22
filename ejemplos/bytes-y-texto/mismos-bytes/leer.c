#include <stdint.h>
#include <stdio.h>
#include <string.h>

int main(void) {
    const char texto[] = "hola";
    uint32_t entero;
    float decimal;

    memcpy(&entero, texto, 4);
    memcpy(&decimal, texto, 4);

    printf("como texto:            %s\n", texto);
    printf("como uint32_t:         %u\n", entero);
    printf("en hexadecimal:        %x\n", entero);
    printf("como float:            %g\n", decimal);
}
