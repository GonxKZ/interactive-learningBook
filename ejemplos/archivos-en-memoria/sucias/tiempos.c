#include <fcntl.h>
#include <stdio.h>
#include <time.h>
#include <unistd.h>

static double microsegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e6 + t.tv_nsec / 1e3;
}

int main(void) {
    static char pagina[4096] = "hola";
    int fd = open("nota", O_WRONLY | O_CREAT | O_TRUNC, 0600);
    for (int i = 1; i <= 3; i++) {
        // region: medir
        double t0 = microsegundos();
        if (write(fd, pagina, sizeof pagina) != sizeof pagina) return 1;
        double t1 = microsegundos();
        fsync(fd);
        double t2 = microsegundos();
        // endregion
        printf("página %d: write %.0f us, fsync %.0f us\n", i, t1 - t0, t2 - t1);
    }
}
