#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <sys/eventfd.h>
#include <sys/socket.h>
#include <unistd.h>

// region: leer
static void leer(const char *que, int descriptor) {
    unsigned char sitio[8] = {0};
    ssize_t n = read(descriptor, sitio, 8);
    printf("%s devuelve %2zd ", que, n);
    if (n == -1) printf(" %s", strerror(errno));
    for (ssize_t i = 0; i < n; i++) printf(" %02x", sitio[i]);
    printf("\n");
}
// endregion

// region: main
int main(void) {
    int tubo[2], par[2];
    if (pipe(tubo) == -1 || write(tubo[1], "hola", 4) != 4) return 1;
    if (socketpair(AF_UNIX, SOCK_STREAM, 0, par) == -1 || write(par[1], "hola", 4) != 4) return 1;

    leer("archivo  ", open("leer.c", O_RDONLY));
    leer("tubería  ", tubo[0]);
    leer("socket   ", par[0]);
    leer("/dev/zero", open("/dev/zero", O_RDONLY));
    leer("/dev/null", open("/dev/null", O_RDONLY));
    leer("contador ", eventfd(5, 0));
    leer("carpeta  ", open(".", O_RDONLY));
}
// endregion
