#include <stdio.h>

static int di(const char *cual) {
    puts(cual);
    return 1;
}

static int suma(int a, int b) { return a + b; }

int main(void) {
    return suma(di("izquierda"), di("derecha")) == 2 ? 0 : 1;
}
