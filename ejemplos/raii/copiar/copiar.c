#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

// region: copiar
int copiar(const char *de, const char *a) {
    int resultado = -1;
    int origen = open(de, O_RDONLY);
    if (origen == -1) return -1;
    int destino = open(a, O_WRONLY | O_CREAT | O_TRUNC, 0644);
    if (destino == -1) goto cerrar_origen;
    char *bufer = malloc(65536);
    if (bufer == NULL) goto cerrar_destino;

    ssize_t leidos;
    while ((leidos = read(origen, bufer, 65536)) > 0)
        if (write(destino, bufer, leidos) != leidos) goto liberar;
    if (leidos == 0) resultado = 0;

liberar:
    free(bufer);
cerrar_destino:
    close(destino);
cerrar_origen:
    close(origen);
    return resultado;
}
// endregion

int main(void) {
    printf("%d\n", copiar("copiar.c", "copia.txt"));
    printf("%d\n", copiar("no-existe.txt", "copia.txt"));
    printf("%d\n", copiar("copiar.c", "/dev/full"));
}
