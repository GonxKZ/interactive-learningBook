#include <errno.h>
#include <fcntl.h>
#include <poll.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static int llamadas = 0;

// region: escribir_todo
static bool escribir_todo(int donde, const char *que, size_t cuantos) {
    while (cuantos > 0) {
        ssize_t escritos = write(donde, que, cuantos);
        llamadas++;
        if (escritos >= 0) {
            que += escritos;     // por dónde vamos
            cuantos -= escritos; // cuánto queda
        } else if (errno == EAGAIN) { // ahora no cabe nada: espera a que quepa
            struct pollfd hueco = {.fd = donde, .events = POLLOUT};
            poll(&hueco, 1, -1);
        } else if (errno != EINTR) {
            return false; // un error de verdad
        }
    }
    return true;
}
// endregion

int main(void) {
    static char letras[1000000];
    memset(letras, 'a', sizeof letras);
    int tubo[2];
    if (pipe(tubo) == -1) return 1;
    if (fork() == 0) { // el que lee, despacio
        close(tubo[1]);
        long leidos = 0, n;
        char trozo[10000];
        while ((n = read(tubo[0], trozo, sizeof trozo)) > 0) leidos += n, usleep(100);
        printf("han llegado %ld letras\n", leidos);
        return 0;
    }
    close(tubo[0]);
    fcntl(tubo[1], F_SETFL, O_NONBLOCK); // que write no espere: que escriba lo que quepa
    bool bien = escribir_todo(tubo[1], letras, sizeof letras);
    fprintf(stderr, "%s, con %d llamadas a write\n", bien ? "todo escrito" : "error", llamadas);
}
