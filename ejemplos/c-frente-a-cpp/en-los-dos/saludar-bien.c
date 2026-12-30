#include <stdio.h>

int saludar(void) {
    puts("hola");
    return 0;
}

void otra(void) {
    puts("otra");
}

int main(void) {
    saludar();
    puts("fin");
}
