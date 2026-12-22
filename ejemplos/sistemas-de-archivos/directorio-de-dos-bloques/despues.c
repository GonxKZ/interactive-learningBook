#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

enum { BLOQUE = 4096, RAIZ = 2 };

static int disco;

// region: leer
static void leer(void *destino, size_t bytes, long posicion) {
    if (pread(disco, destino, bytes, posicion) < 0) {
        perror("pread");
        exit(1);
    }
}

// Un número de 1, 2 o 4 bytes, con el byte de menor peso delante.
static unsigned numero(long posicion, int bytes) {
    unsigned char b[4] = {0};
    leer(b, bytes, posicion);
    return b[0] | b[1] << 8 | b[2] << 16 | (unsigned)b[3] << 24;
}
// endregion

// region: inodo
static long sitio_del_inodo(int n) {
    int tamano = numero(1024 + 88, 2); // lo dice el superbloque
    int tabla = numero(BLOQUE + 8, 4); // lo dice el descriptor del grupo
    return (long)tabla * BLOQUE + (n - 1) * tamano;
}
// endregion

// region: buscar
static int buscar(int bloque, const char *nombre) {
    long entrada = (long)bloque * BLOQUE;
    long fin = entrada + BLOQUE;
    while (entrada < fin) {
        int inodo = numero(entrada, 4);
        char texto[256] = {0};
        leer(texto, numero(entrada + 6, 1), entrada + 8);
        if (inodo != 0 && strcmp(texto, nombre) == 0) return inodo;
        entrada += numero(entrada + 4, 2); // lo que ocupa esta entrada
    }
    return 0;
}
// endregion

// region: todos
static int buscar_en_todos(int directorio, const char *nombre) {
    long ficha = sitio_del_inodo(directorio);
    int bloques = numero(ficha + 4, 4) / BLOQUE;
    for (int i = 0; i < bloques && i < 12; i++) {
        int encontrado = buscar(numero(ficha + 40 + 4 * i, 4), nombre);
        if (encontrado != 0) return encontrado;
    }
    return 0;
}
// endregion

// region: main
int main(int argc, char **argv) {
    disco = open("disco.img", O_RDONLY);
    if (disco < 0) {
        perror("disco.img");
        return 1;
    }
    int inodo = RAIZ;
    int bloque = numero(sitio_del_inodo(inodo) + 40, 4);
    printf("/ es el inodo %d y su primer bloque es el %d\n", inodo, bloque);

    for (int i = 1; i < argc; i++) {
        inodo = buscar_en_todos(inodo, argv[i]);
        if (inodo == 0) {
            printf("%s no está en ese directorio\n", argv[i]);
            return 1;
        }
        bloque = numero(sitio_del_inodo(inodo) + 40, 4);
        printf("%s es el inodo %d y su primer bloque es el %d\n", argv[i], inodo, bloque);
    }

    char primero;
    leer(&primero, 1, (long)bloque * BLOQUE);
    printf("el primer byte está en %ld y es '%c'\n", (long)bloque * BLOQUE, primero);
}
// endregion
