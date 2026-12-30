// Le manda a otro proceso la dirección de una variable, y el otro la usa.
#define _GNU_SOURCE
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

// region: puntero
static void otro_proceso(const char *texto) {
    int *p = (int *)strtoull(texto, NULL, 16);
    printf("la dirección ha llegado entera\n");
    fflush(stdout);
    printf("y ahí hay un %d\n", *p);
}

int main(int argc, char **argv) {
    if (argc > 1) {
        otro_proceso(argv[1]);
        return 0;
    }
    int *butaca = malloc(sizeof *butaca);
    *butaca = 12;
    char texto[32];
    snprintf(texto, sizeof texto, "%p", (void *)butaca);
    printf("aquí hay un %d\n", *butaca);
    fflush(stdout);
    if (fork() == 0) {
        execl("/proc/self/exe", argv[0], texto, (char *)NULL);
        _exit(1);
    }
    int estado;
    wait(&estado);
    if (WIFSIGNALED(estado)) {
        printf("al otro lo ha matado %s\n", strsignal(WTERMSIG(estado)));
    }
    free(butaca);
}
// endregion
