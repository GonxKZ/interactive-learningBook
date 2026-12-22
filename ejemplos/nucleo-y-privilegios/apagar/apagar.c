#include <stdio.h>

int main(void) {
    fprintf(stderr, "voy a apagar las interrupciones\n");
    __asm__("cli");
    fprintf(stderr, "apagadas\n");
}
