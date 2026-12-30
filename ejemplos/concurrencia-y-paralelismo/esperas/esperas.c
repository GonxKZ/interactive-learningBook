// Las tres maneras de pedir un dato que todavía no ha llegado.
#include <aio.h>
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <time.h>
#include <unistd.h>

static long hechas;

static void un_poco_de_trabajo(void) {
    for (volatile int i = 0; i < 1000; i++) {}
    hechas++;
}

// Un hijo que escribe «listo» dentro de un rato. Devuelve por dónde se lee.
static int alguien_que_tarda(void) {
    int tubo[2];
    if (pipe(tubo) != 0) return -1;
    if (fork() == 0) {
        struct timespec rato = {.tv_nsec = 100'000'000};
        nanosleep(&rato, nullptr);
        _exit(write(tubo[1], "listo", 5) == 5 ? 0 : 1);
    }
    close(tubo[1]);
    return tubo[0];
}

int main(void) {
    char texto[6] = "";

    // region: bloquea
    int uno = alguien_que_tarda();
    ssize_t n = read(uno, texto, 5);
    printf("read bloqueando: %zd bytes, trabajo mientras: %ld\n", n, hechas);
    // endregion

    // region: no-bloquea
    int dos = alguien_que_tarda();
    fcntl(dos, F_SETFL, O_NONBLOCK);
    long veces = 0;
    while ((n = read(dos, texto, 5)) == -1 && errno == EAGAIN) {
        veces++;
        un_poco_de_trabajo();
    }
    printf("read sin bloquear: %zd bytes tras %ld veces sin nada\n", n, veces);
    // endregion

    // region: asincrona
    int tres = alguien_que_tarda();
    memset(texto, 0, sizeof texto);
    struct aiocb pedido = {
        .aio_fildes = tres, .aio_buf = texto, .aio_nbytes = 5};
    hechas = 0;
    aio_read(&pedido);
    while (aio_error(&pedido) == EINPROGRESS) un_poco_de_trabajo();
    printf("aio_read: %zd bytes, trabajo mientras: %ld, texto: %s\n",
           aio_return(&pedido), hechas, texto);
    // endregion
}
