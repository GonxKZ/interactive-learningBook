#include <stdio.h>

// region: siguiente
static int siguiente(void) {
    static int contador = 0;
    contador = contador + 1;
    return contador;
}
// endregion

int main(void) {
    for (int i = 0; i < 3; i++) printf("%d ", siguiente());
    puts("");
}
