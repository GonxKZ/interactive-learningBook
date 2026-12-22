#define _GNU_SOURCE
#include <stdio.h>
#include <string.h>
#include <sys/mman.h>

long kib(const char *campo) {
    FILE *estado = fopen("/proc/self/status", "r");
    char linea[256];
    long valor = -1;
    while (fgets(linea, sizeof linea, estado))
        if (strncmp(linea, campo, strlen(campo)) == 0)
            sscanf(linea + strlen(campo), ": %ld", &valor);
    fclose(estado);
    return valor;
}

// region: main
int main(void) {
    const long terabyte = 1L << 40;
    kib("VmSize"); // la primera lectura gasta memoria propia: que no cuente
    long direcciones = kib("VmSize"), ram = kib("RssAnon"), disco = kib("VmSwap");

    char *p = mmap(NULL, terabyte, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS | MAP_NORESERVE, -1, 0);
    if (p == MAP_FAILED) return 1;
    p[0] = 1;
    p[terabyte - 1] = 1;

    direcciones = kib("VmSize") - direcciones;
    ram = kib("RssAnon") - ram;
    disco = kib("VmSwap") - disco;
    printf("direcciones nuevas: %ld KiB\nRAM nueva: %ld KiB\ndisco nuevo: %ld KiB\n",
           direcciones, ram, disco);
    return 0;
}
// endregion
