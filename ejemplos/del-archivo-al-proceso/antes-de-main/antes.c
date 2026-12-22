#include <stdio.h>

[[gnu::constructor]] static void preparar(void) {
    puts("preparar");
}

int main(void) {
    puts("main");
}
