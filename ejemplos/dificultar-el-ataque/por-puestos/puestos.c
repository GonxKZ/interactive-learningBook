#define _GNU_SOURCE
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

[[gnu::noinline]]
long apunta(int puesto) {
    volatile long casillas[4] = {};
    casillas[puesto] = 1; // nadie comprueba el puesto
    return casillas[0];
}

int main(void) {
    for (int puesto = 0; puesto < 9; puesto += 1) {
        pid_t hijo = fork();
        if (hijo == 0) {
            close(2); // sin los mensajes de la biblioteca
            apunta(puesto);
            _exit(0);
        }
        int fin;
        waitpid(hijo, &fin, 0);
        printf("casillas[%d] = 1   %s\n", puesto,
               WIFSIGNALED(fin) ? sigabbrev_np(WTERMSIG(fin)) : "vuelve");
    }
}
