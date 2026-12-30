#define _GNU_SOURCE
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/sendfile.h>
#include <unistd.h>

enum { MIB = 1 << 20, LARGO = 16 * MIB };

/// Memoria propia del proceso, la que no sale de ningún archivo, en MiB.
static long propia(void)
{
    char linea[128];
    long kib = 0;
    FILE *f = fopen("/proc/self/status", "r");
    while (f && fgets(linea, sizeof linea, f))
        if (sscanf(linea, "RssAnon: %ld", &kib) == 1) break;
    if (f) fclose(f);
    return (kib + 512) / 1024;
}

/// Cuánto del archivo tiene el sistema operativo en la memoria, en MiB.
static long en_la_cache(int archivo)
{
    const size_t paginas = LARGO / (size_t)sysconf(_SC_PAGESIZE);
    unsigned char *hay = malloc(paginas);
    void *p = mmap(nullptr, LARGO, PROT_READ, MAP_SHARED, archivo, 0);
    if (hay == nullptr || p == MAP_FAILED || mincore(p, LARGO, hay) != 0) abort();
    long total = 0;
    for (size_t i = 0; i < paginas; ++i) total += hay[i] & 1;
    munmap(p, LARGO);
    free(hay);
    return total * sysconf(_SC_PAGESIZE) / MIB;
}

static void dice(const char *cuando, int archivo)
{
    printf("%-36s %8ld MiB %10ld MiB\n", cuando, propia(), en_la_cache(archivo));
}

int main(int argc, char **argv)
{
    const bool guarda = argc > 1 && strcmp(argv[1], "guarda") == 0;
    const int archivo = open("segmento.log", O_RDWR | O_CREAT, 0600);
    const int nada = open("/dev/null", O_WRONLY);
    if (archivo < 0 || nada < 0) return 1;

    if (guarda) {
        // region: guarda
        char *mensajes = malloc(LARGO);
        if (mensajes == nullptr) return 1;
        memset(mensajes, 'm', LARGO);
        for (size_t hecho = 0; hecho < LARGO;) {
            const ssize_t n = write(archivo, mensajes + hecho, LARGO - hecho);
            if (n <= 0) return 1;
            hecho += (size_t)n;
        }
        // endregion
        dice("con los mensajes en el programa", archivo);
        return 0;
    }

    dice("otro programa, recién arrancado", archivo);
    // region: manda
    off_t desde = 0;
    while (desde < LARGO)
        if (sendfile(nada, archivo, &desde, (size_t)(LARGO - desde)) <= 0) return 1;
    // endregion
    dice("cuando ya lo ha mandado todo", archivo);
}
