#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>

enum { MIB = 1024 * 1024 };

// #region campo
static long campo(const char *archivo, const char *formato) {
    char ruta[512], linea[256];
    long valor = 0;
    snprintf(ruta, sizeof ruta, "%s/%s", getenv("GRUPO"), archivo);
    FILE *cuenta = fopen(ruta, "r");
    if (cuenta == nullptr) return -1;
    while (fgets(linea, sizeof linea, cuenta) != nullptr)
        if (sscanf(linea, formato, &valor) == 1) break;
    fclose(cuenta);
    return valor;
}

static void fila(const char *cuando) {
    printf("%-24s %6ld %10ld %9ld %14ld\n", cuando, campo("memory.current", "%ld") / MIB,
           campo("memory.stat", "anon %ld") / MIB, campo("memory.stat", "file %ld") / MIB,
           campo("memory.events", "max %ld"));
}
// #endregion campo

// #region leer
static void leer(long mib) {
    static char trozo[MIB];
    int datos = open("datos", O_RDONLY);
    for (long i = 0; i < mib; i++)
        if (read(datos, trozo, MIB) <= 0) break;
    close(datos);
}
// #endregion leer

// #region pasos
int main() {
    printf("máximo del grupo: %ld MiB\n\n", campo("memory.max", "%ld") / MIB);
    printf("                          total  programas  archivos  choques con\n");
    printf("                           (MiB)     (MiB)     (MiB)     el máximo\n");
    fila("al empezar");

    char *propia = mmap(nullptr, 64 * MIB, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (propia == MAP_FAILED) return 1;
    memset(propia, 1, 64 * MIB);
    fila("tras escribir 64 MiB");

    leer(80);
    fila("tras leer 80 MiB");

    leer(250);
    fila("tras leer 250 MiB");

    munmap(propia, 64 * MIB);
    fila("tras soltar los 64 MiB");
}
// #endregion pasos
