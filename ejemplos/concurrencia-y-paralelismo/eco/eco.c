// Un servidor de eco con un solo hilo y tres clientes.
#include <poll.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

#define CLIENTES 3
#define MENSAJES 20

static void duerme(int ms) {
    nanosleep(&(struct timespec){.tv_nsec = ms * 1'000'000L}, nullptr);
}

static double milisegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

// Manda sus mensajes de uno en uno y apunta la respuesta que más tarda.
static void cliente(int numero, int conexion) {
    double peor = 0;
    for (int i = 0; i < MENSAJES; i++) {
        char texto[16], eco[16];
        // El cliente 0 pide una vez algo que cuesta.
        const char *que = numero == 0 && i == 10 ? "despacio" : "hola";
        int n = snprintf(texto, sizeof texto, "%s", que);
        double antes = milisegundos();
        if (write(conexion, texto, n) != n) exit(1);
        if (read(conexion, eco, sizeof eco) != n) exit(1);
        double tardo = milisegundos() - antes;
        if (tardo > peor) peor = tardo;
        duerme(5);
    }
    dprintf(1, "cliente %d: su peor respuesta %s\n", numero,
            peor < 250 ? "tardó menos de 250 ms" : "tardó más de 250 ms");
    exit(0);
}

// region: manejador
static void atiende(int conexion, char *texto, ssize_t n) {
    if (n == 8) duerme(300);  // «despacio»: un manejador que se bloquea
    if (write(conexion, texto, n) != n) perror("write");
}
// endregion

int main(void) {
    struct pollfd vigila[CLIENTES];
    for (int i = 0; i < CLIENTES; i++) {
        int par[2];
        socketpair(AF_UNIX, SOCK_STREAM, 0, par);
        if (fork() == 0) {
            for (int j = 0; j < i; j++) close(vigila[j].fd);
            close(par[0]);
            cliente(i, par[1]);
        }
        close(par[1]);
        vigila[i] = (struct pollfd){.fd = par[0], .events = POLLIN};
    }

    // region: bucle
    int abiertas = CLIENTES;
    while (abiertas > 0) {
        poll(vigila, CLIENTES, -1);
        for (int i = 0; i < CLIENTES; i++) {
            if (vigila[i].revents == 0) continue;
            char texto[16];
            ssize_t n = read(vigila[i].fd, texto, sizeof texto);
            if (n > 0) {
                atiende(vigila[i].fd, texto, n);
            } else {
                close(vigila[i].fd);
                vigila[i].fd = -1;
                abiertas--;
            }
        }
    }
    // endregion
    while (wait(nullptr) > 0) {}
}
