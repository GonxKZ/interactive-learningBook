#include <stdio.h>

// region: azar
static unsigned x = 1;

int azar(void) {
    x = (x * 1103515245u + 12345u) % 2147483648u;
    return (int)(x / 65536u);
}

void sembrar(unsigned semilla) { x = semilla; }
// endregion

// region: main
int main(void) {
    for (int i = 0; i < 4; i++) printf("%d ", azar());
    puts("");
    sembrar(1);
    for (int i = 0; i < 4; i++) printf("%d ", azar());
    puts("");
}
// endregion
