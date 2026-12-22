// Apunta cada reserva y cada liberación de memoria dinámica de un programa, para que el grabador de
// ejecuciones sepa qué bloques existen en cada instante. Se carga con LD_PRELOAD y escribe en el
// archivo que diga REGISTRO_DE_MEMORIA una línea por operación:
//
//   M <dirección> <bytes> <quién>      malloc, y calloc
//   R <dirección> <bytes> <quién> <anterior>   realloc
//   F <dirección> 0 <quién>            free
//
// «quién» es la dirección desde la que se llamó: el grabador descarta lo que pide la biblioteca de C
// para sí misma. No usa nada que pueda reservar memoria: solo write().
//
// También deja la salida estándar con búfer de línea, como la tiene un programa en una terminal: así el
// texto aparece en el instante en que se escribe su línea, y no todo al terminar.
#define _GNU_SOURCE
#include <fcntl.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

extern void *__libc_malloc(size_t);
extern void *__libc_calloc(size_t, size_t);
extern void *__libc_realloc(void *, size_t);
extern void __libc_free(void *);

static int registro = -1;

// Con esto se rellena lo que da malloc: así se sabe en qué parte de un bloque no ha escrito nadie todavía.
// Tiene que ser la misma marca que en grabar.py.
enum { MARCA = 0xa5 };

static size_t hexadecimal(char *destino, uintptr_t numero) {
    char cifras[2 * sizeof numero];
    size_t cuantas = 0;
    do {
        cifras[cuantas++] = "0123456789abcdef"[numero & 0xf];
        numero >>= 4;
    } while (numero != 0);
    destino[0] = '0';
    destino[1] = 'x';
    for (size_t i = 0; i < cuantas; i++) destino[2 + i] = cifras[cuantas - 1 - i];
    return 2 + cuantas;
}

static size_t decimal(char *destino, size_t numero) {
    char cifras[24];
    size_t cuantas = 0;
    do {
        cifras[cuantas++] = (char)('0' + numero % 10);
        numero /= 10;
    } while (numero != 0);
    for (size_t i = 0; i < cuantas; i++) destino[i] = cifras[cuantas - 1 - i];
    return cuantas;
}

static void apuntar(char clase, void *direccion, size_t bytes, void *quien, void *anterior) {
    if (registro < 0) return;
    char linea[128];
    size_t largo = 0;
    linea[largo++] = clase;
    linea[largo++] = ' ';
    largo += hexadecimal(linea + largo, (uintptr_t)direccion);
    linea[largo++] = ' ';
    largo += decimal(linea + largo, bytes);
    linea[largo++] = ' ';
    largo += hexadecimal(linea + largo, (uintptr_t)quien);
    if (clase == 'R') {
        linea[largo++] = ' ';
        largo += hexadecimal(linea + largo, (uintptr_t)anterior);
    }
    linea[largo++] = '\n';
    if (write(registro, linea, largo) < 0) registro = -1;
}

__attribute__((constructor)) static void empezar(void) {
    const char *ruta = getenv("REGISTRO_DE_MEMORIA");
    if (ruta != NULL) registro = open(ruta, O_WRONLY | O_CREAT | O_TRUNC | O_CLOEXEC, 0600);
    setvbuf(stdout, NULL, _IOLBF, BUFSIZ);
}

void *malloc(size_t bytes) {
    void *bloque = __libc_malloc(bytes);
    if (bloque != NULL) {
        apuntar('M', bloque, bytes, __builtin_return_address(0), NULL);
        if (registro >= 0) memset(bloque, MARCA, bytes);
    }
    return bloque;
}

void *calloc(size_t cuantos, size_t cada_uno) {
    void *bloque = __libc_calloc(cuantos, cada_uno);
    if (bloque != NULL) apuntar('M', bloque, cuantos * cada_uno, __builtin_return_address(0), NULL);
    return bloque;
}

void *realloc(void *anterior, size_t bytes) {
    void *bloque = __libc_realloc(anterior, bytes);
    if (bloque != NULL || bytes == 0) apuntar('R', bloque, bytes, __builtin_return_address(0), anterior);
    return bloque;
}

void free(void *bloque) {
    if (bloque != NULL) apuntar('F', bloque, 0, __builtin_return_address(0), NULL);
    __libc_free(bloque);
}
