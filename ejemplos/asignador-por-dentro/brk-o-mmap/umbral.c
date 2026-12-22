#include <stdlib.h>
#include <unistd.h>

// Escribe un rótulo entre las llamadas al sistema que enseña strace.
static void rotulo(const char *texto, size_t largo) { (void)!write(1, texto, largo); }
#define ROTULO(texto) rotulo(texto "\n", sizeof texto)

// region: main
int main(void) {
    ROTULO("cien bytes");
    char *a = malloc(100);
    ROTULO("cien mil bytes");
    char *b = malloc(100000);
    ROTULO("doscientos mil bytes");
    char *c = malloc(200000);
    ROTULO("liberar los doscientos mil");
    free(c);
    ROTULO("liberar los demás");
    free(b);
    free(a);
}
// endregion
