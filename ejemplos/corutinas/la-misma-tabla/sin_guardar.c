#include <stdio.h>

// Como setjmp y longjmp, pero sin llamar a ninguna función, que también usaría la pila.
static void *en_main[5], *en_cuenta[5];

static void cuenta(void) {
    for (volatile int i = 0; i < 3; i++) {
        if (i < 2) continue;                   // las dos primeras vueltas no paran
        if (__builtin_setjmp(en_cuenta) == 0) {
            printf("cuenta para con un %d\n", i);
            __builtin_longjmp(en_main, 1);     // vuelve a main y deja su marco donde estaba
        }
        printf("al seguir, i vale %d\n", i);
    }
}

static void tabla(void) {
    for (volatile int fila = 0; fila < 2; fila++) cuenta();
}

static void otra(void) {                       // una función cualquiera, que usa la pila como todas
    [[maybe_unused]] volatile int suyas[40];
    for (int k = 0; k < 40; k++) suyas[k] = 7;
}

int main(int palabras, char **) {
    static int seguidas;                       // esta no está en la pila
    setvbuf(stdout, NULL, _IONBF, 0);
    if (__builtin_setjmp(en_main) == 0) tabla();
    if (palabras == 1) otra();
    if (seguidas++ < 2) __builtin_longjmp(en_cuenta, 1);
}
