#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

// region: leer
// Cuántas partículas dice tener el archivo. -1 si no se puede saber.
int leer_cuantas(const char *ruta) {
    int fd = open(ruta, O_RDONLY);
    if (fd == -1) return -1;

    char cabecera[8];
    if (read(fd, cabecera, 8) != 8) return -1;
    if (memcmp(cabecera, "PART", 4) != 0) return -1;

    int cuantas;
    memcpy(&cuantas, cabecera + 4, 4);
    close(fd);
    return cuantas;
}
// endregion

static void crear(const char *ruta, const char *marca, int cuantas) {
    FILE *archivo = fopen(ruta, "wb");
    if (archivo == NULL) return;
    fwrite(marca, 1, 4, archivo);
    fwrite(&cuantas, 4, 1, archivo);
    fclose(archivo);
}

int main(void) {
    crear("buena.part", "PART", 1000);
    crear("mala.part", "OTRO", 1000);
    // region: probar
    printf("buena.part: %d\n", leer_cuantas("buena.part"));
    for (int i = 0; i < 100; ++i) leer_cuantas("mala.part");
    printf("buena.part: %d\n", leer_cuantas("buena.part"));
    printf("motivo: %s\n", strerror(errno));
    // endregion
}
