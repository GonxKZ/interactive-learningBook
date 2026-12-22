#include <stdlib.h>
#include <string.h>
#include <unistd.h>

enum { MIDE = 20000000 };

static void rotulo(const char *texto, size_t largo) { (void)!write(1, texto, largo); }
#define ROTULO(texto) rotulo(texto "\n", sizeof texto)

// region: main
int main(void) {
    ROTULO("primera vuelta");
    char *p = malloc(MIDE);
    memset(p, 1, MIDE);
    free(p);
    ROTULO("segunda vuelta");
    p = malloc(MIDE);
    memset(p, 1, MIDE);
    free(p);
    ROTULO("fin");
}
// endregion
