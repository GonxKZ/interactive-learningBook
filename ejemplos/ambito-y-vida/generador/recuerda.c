#include <stdio.h>

// region: azar
static int azar(void) {
    static unsigned x = 1;
    x = (x * 1103515245u + 12345u) % 2147483648u;
    return (int)(x / 65536u);
}
// endregion

int main(void) {
    for (int i = 0; i < 4; i++) printf("%d ", azar());
    puts("");
}
