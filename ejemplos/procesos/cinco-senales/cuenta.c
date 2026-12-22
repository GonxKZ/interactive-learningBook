#include <signal.h>
#include <stdio.h>
#include <unistd.h>

static volatile sig_atomic_t veces = 0;
static volatile sig_atomic_t seguir = 1;

static void una_mas(int) { veces = veces + 1; }
static void acaba(int) { seguir = 0; }

int main(void) {
    signal(SIGUSR1, una_mas);
    signal(SIGTERM, acaba);
    while (seguir) usleep(1000);
    printf("veces que se ha ejecutado el manejador: %d\n", (int)veces);
    return 0;
}
