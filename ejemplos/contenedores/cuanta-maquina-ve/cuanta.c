#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

// Lee un número de un archivo del grupo de control de este proceso.
static long del_grupo(const char *archivo) {
    char ruta[512];
    snprintf(ruta, sizeof ruta, "%s/%s", getenv("GRUPO"), archivo);
    long valor = -1;
    FILE *cuenta = fopen(ruta, "r");
    if (cuenta != nullptr && fscanf(cuenta, "%ld", &valor) != 1) valor = -1;
    return valor;
}

int main(void) {
    printf("memoria de la máquina  %5ld MiB\n",
           sysconf(_SC_PHYS_PAGES) / 256);
    printf("procesadores           %5ld\n", sysconf(_SC_NPROCESSORS_ONLN));
    printf("memoria permitida      %5ld MiB\n",
           del_grupo("memory.max") >> 20);
    printf("procesos permitidos    %5ld\n", del_grupo("pids.max"));
}
