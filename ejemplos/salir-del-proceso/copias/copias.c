#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <sys/sendfile.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <unistd.h>

enum { BYTES = 1 << 20 }; // 1 MiB

int main(int argc, char **argv) {
    bool directo = argc > 1 && strcmp(argv[1], "sendfile") == 0;
    static char trozo[4096];
    int archivo = open("foto.bin", O_RDWR | O_CREAT | O_TRUNC, 0600);
    ftruncate(archivo, BYTES);
    int par[2];
    socketpair(AF_UNIX, SOCK_STREAM, 0, par);

    if (fork() == 0) { // el hijo recibe y cuenta
        close(par[1]);
        long total = 0;
        for (ssize_t n; (n = recv(par[0], trozo, sizeof trozo, 0)) > 0;)
            total += n;
        printf("recibidos %ld bytes\n", total);
        return 0;
    }
    close(par[0]);
    // region: enviar
    if (directo) {
        off_t desde = 0;
        while (desde < BYTES) sendfile(par[1], archivo, &desde, BYTES - desde);
    } else {
        for (ssize_t n; (n = read(archivo, trozo, sizeof trozo)) > 0;)
            write(par[1], trozo, n);
    }
    // endregion
    close(par[1]);
    wait(nullptr);
}
