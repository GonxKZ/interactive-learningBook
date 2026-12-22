#define _GNU_SOURCE
#include <errno.h>
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <sys/uio.h>
#include <sys/wait.h>
#include <unistd.h>

static int x = 1;

// region: mira
static void mira(const char *quien, pid_t otro) {
    int visto;
    struct iovec aqui = {&visto, sizeof visto};
    struct iovec alli = {&x, sizeof x};       // la misma dirección, pero de su memoria
    if (process_vm_readv(otro, &aqui, 1, &alli, 1, 0) == sizeof visto)
        printf("%s: la mía vale %d y la suya, %d\n", quien, x, visto);
    else
        printf("%s: la mía vale %d y la suya, %s\n", quien, x, strerror(errno));
    fflush(stdout);
}
// endregion

int main(void) {
    int listo[2];
    char c = 0;
    pipe(listo);
    pid_t hijo = fork();
    if (hijo == 0) {
        x = 2;
        mira("el hijo ", getppid());
        write(listo[1], &c, 1);
        pause();
    }
    read(listo[0], &c, 1);          // espera a que el hijo haya mirado
    mira("el padre", hijo);
    kill(hijo, SIGKILL);
    wait(nullptr);
    return 0;
}
