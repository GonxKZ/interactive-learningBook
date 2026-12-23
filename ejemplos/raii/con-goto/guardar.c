#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <threads.h>
#include <unistd.h>

struct particula { double x, v; };
static mtx_t cerrojo;

// region: guardar
int guardar(const char *ruta, const struct particula *p, size_t n) {
    int resultado = -1;
    if (mtx_lock(&cerrojo) != thrd_success) return -1;

    size_t bytes = 8 + n * sizeof *p;
    char *bufer = malloc(bytes);
    if (bufer == NULL) goto abrir_cerrojo;
    memcpy(bufer, "PART", 4);
    int cuantas = n;
    memcpy(bufer + 4, &cuantas, 4);
    memcpy(bufer + 8, p, n * sizeof *p);

    int fd = open(ruta, O_WRONLY | O_CREAT | O_TRUNC, 0644);
    if (fd == -1) goto liberar;
    if (write(fd, bufer, bytes) != (ssize_t)bytes) goto cerrar;
    if (fsync(fd) == -1) goto cerrar;
    resultado = 0;

cerrar:
    close(fd);
liberar:
    free(bufer);
abrir_cerrojo:
    mtx_unlock(&cerrojo);
    return resultado;
}
// endregion

int main(void) {
    mtx_init(&cerrojo, mtx_plain);
    struct particula p[2] = {{0.0, 1.0}, {1.0, 0.5}};
    printf("nube.part: %d\n", guardar("nube.part", p, 2));
    printf("no/existe.part: %d\n", guardar("no/existe.part", p, 2));
    printf("/dev/full: %d\n", guardar("/dev/full", p, 2));
}
