#define _GNU_SOURCE
#include <errno.h>
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

int main(void) {
    setpgid(0, 0); // un grupo de señales para él y sus hijos
    int hijos = 0;
    for (;;) {
        pid_t quien = fork();
        if (quien == 0)
            for (;;) pause(); // el hijo no hace nada
        if (quien < 0) break;
        hijos += 1;
    }
    printf("%d hijos, y al pedir otro: %s\n", hijos, strerror(errno));
    fflush(stdout);
    signal(SIGTERM, SIG_IGN);
    kill(0, SIGTERM); // acaba con todos los del grupo menos él
}
