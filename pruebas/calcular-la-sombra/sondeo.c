/*
 * Pregunta a AddressSanitizer. Primero, qué sombra pone alrededor de dos bloques seguidos de cada
 * tamaño. Después, qué accesos detecta, probando uno en cada proceso.
 */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/wait.h>
#include <unistd.h>

enum { GRANO = 8, DE_ANTES = 16, DESPLAZAMIENTO = 0x7fff8000 };

static const char *a, *b;

static void pedir_dos(int bytes) {
    a = malloc(bytes);
    b = malloc(bytes);
}

__attribute__((no_sanitize("address"))) static void escribir_sombra(const char *desde, long cuantos) {
    const unsigned char *sombra = (const unsigned char *)(((uintptr_t)desde >> 3) + DESPLAZAMIENTO);
    for (long i = 0; i < cuantos; i++) printf("%02x", sombra[i]);
}

/* Cada caso va en su proceso, porque el primer aviso termina el programa. */
static int en_otro_proceso(void (*caso)(int, long, int), int bytes, long desde, int tamano) {
    fflush(stdout);
    pid_t hijo = fork();
    if (hijo == 0) {
        caso(bytes, desde, tamano);
        fflush(stdout);
        _exit(0);
    }
    int estado;
    waitpid(hijo, &estado, 0);
    return estado;
}

static void ver_sombra(int bytes, long, int) {
    pedir_dos(bytes);
    long distancia = b - a, cuantos = (DE_ANTES + 2 * distancia) / GRANO;
    printf("sombra %d %ld %d ", bytes, distancia, (int)((uintptr_t)a % 16));
    escribir_sombra(a - DE_ANTES, cuantos);
    free((void *)a);
    printf(" ");
    escribir_sombra(a - DE_ANTES, cuantos);
    printf("\n");
}

static void acceder(int bytes, long desde, int tamano) {
    pedir_dos(bytes);
    const char *p = a + desde;
    if (tamano == 1) *(volatile const uint8_t *)p;
    if (tamano == 2) *(volatile const uint16_t *)p;
    if (tamano == 4) *(volatile const uint32_t *)p;
    if (tamano == 8) *(volatile const uint64_t *)p;
}

static void ver_distancia(int bytes, long, int) {
    pedir_dos(bytes);
    _exit((int)(b - a) / GRANO);
}

int main() {
    for (int bytes = 1; bytes <= 200; bytes++) en_otro_proceso(ver_sombra, bytes, 0, 0);

    const int probados[] = {1, 8, 13, 24, 100};
    for (int i = 0; i < 5; i++) {
        int bytes = probados[i];
        long distancia = WEXITSTATUS(en_otro_proceso(ver_distancia, bytes, 0, 0)) * GRANO;
        for (int tamano = 1; tamano <= 8; tamano *= 2) {
            printf("accesos %d %d ", bytes, tamano);
            for (long desde = -DE_ANTES; desde < distancia + bytes; desde++)
                putchar(en_otro_proceso(acceder, bytes, desde, tamano) == 0 ? '.' : 'X');
            printf("\n");
        }
    }
}
