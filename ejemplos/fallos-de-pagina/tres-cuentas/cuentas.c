#include <stdio.h>
#include <string.h>
#include <sys/mman.h>

enum { MIB = 1024 * 1024 };

typedef struct { long reservada, comprometida, residente; } cuentas;

// region: contar
// Suma las regiones de /proc/self/smaps. Linux marca con «ac» las que cuentan como promesa.
static cuentas contar(void) {
    static char linea[512];
    cuentas c = {0, 0, 0};
    long tamano = 0, dentro = 0;
    FILE *f = fopen("/proc/self/smaps", "r");
    while (f && fgets(linea, sizeof linea, f)) {
        if (sscanf(linea, "Size: %ld", &tamano) == 1) c.reservada += tamano;
        if (sscanf(linea, "Rss: %ld", &dentro) == 1) c.residente += dentro;
        if (strncmp(linea, "VmFlags:", 8) == 0 && strstr(linea, " ac")) c.comprometida += tamano;
    }
    if (f) fclose(f);
    return c;
}
// endregion

static void anotar(const char *que) {
    cuentas c = contar();
    printf("%-36s %6ld %6ld %6ld\n", que,
           c.reservada / 1024, c.comprometida / 1024, c.residente / 1024);
}

int main(void) {
    printf("%-36s %6s %6s %6s\n", "(en MiB)", "reserv", "compro", "reside");
    anotar("al empezar");
    // region: pasos
    char *a = mmap(NULL, 1024L * MIB, PROT_NONE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    anotar("A: 1 GiB sin permisos");
    char *b = mmap(NULL, 1024L * MIB, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    anotar("B: 1 GiB para leer y escribir");
    for (long i = 0; i < 100L * MIB; i += 4096) b[i] = 1;
    anotar("escribir en 100 MiB de B");
    mprotect(a, 512L * MIB, PROT_READ | PROT_WRITE);
    anotar("dar permisos a 512 MiB de A");
    madvise(b, 1024L * MIB, MADV_DONTNEED);
    anotar("decir que B ya no hace falta");
    munmap(b, 1024L * MIB);
    anotar("quitar B");
    // endregion
}
