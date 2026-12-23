#include <stdio.h>

int main(void) {
    int vidas = 5;
    typeof((vidas)) otra = vidas;
    otra = otra - 1;
    printf("%d\n", vidas);
}
