#include <stdio.h>
#include <string.h>

int main(void) {
    unsigned char bytes[4] = {0x63, 0x61, 0x6a, 0x61};

    int entero;
    float real;
    memcpy(&entero, bytes, sizeof entero);
    memcpy(&real, bytes, sizeof real);

    printf("como int:       %d\n", entero);
    printf("como float:     %g\n", real);
    printf("como números:   %d %d %d %d\n",
           bytes[0], bytes[1], bytes[2], bytes[3]);
    printf("como letras:    %c%c%c%c\n",
           bytes[0], bytes[1], bytes[2], bytes[3]);

    printf("int + 1:        %d\n", entero + 1);
    printf("float + 1:      %g\n", real + 1);
    printf("¿ha cambiado?   %d\n", real + 1 != real);
}
