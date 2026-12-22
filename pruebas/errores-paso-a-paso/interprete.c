/*
 * Ejecuta programas del instrumento «errores paso a paso» con la glibc de verdad.
 *
 * Lee por la entrada un programa por línea, con las instrucciones separadas por «;»:
 *   p0 24      punteros[0] = malloc(24)
 *   f0         free(punteros[0])
 *   c0 686f    strcpy(punteros[0], "ho")     (el texto, en hexadecimal)
 *   i0         puts(punteros[0])
 *   =1 0       punteros[1] = punteros[0]
 *
 * Cada programa se ejecuta en un proceso hijo, que sale de este antes de que nadie haya usado el
 * montón. Así todos empiezan con el montón vacío, en la misma dirección y con la misma clave en las
 * listas de libres. Este proceso no puede llamar a nada que pida memoria, y por eso escribe con write.
 *
 * La orden «i» tampoco llama a puts, que la primera vez pide a malloc el búfer de stdout. Hace lo mismo que
 * un programa que empieza con setvbuf(stdout, NULL, _IONBF, 0), y así son los del instrumento.
 */
#include <malloc.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/resource.h>
#include <sys/wait.h>
#include <unistd.h>

enum { BYTES_MIRADOS = 0x2000, PUNTEROS = 8 };

static char entrada[1 << 22];
static unsigned char *base;

static void decir(const char *texto) {
    size_t largo = strlen(texto);
    if (write(1, texto, largo) != (ssize_t)largo) _exit(3);
}

static void decir_numero(const char *formato, unsigned long numero) {
    char linea[64];
    snprintf(linea, sizeof linea, formato, numero);
    decir(linea);
}

/* La misma suma que hace `huella` en comparacion.prueba.ts: no depende del orden y los ceros no cuentan. */
static uint32_t huella(void) {
    uint32_t suma = 0;
    for (uint32_t i = 0; i < BYTES_MIRADOS; i++) {
        if (base[i] == 0) continue;
        uint32_t mezcla = (i * 256u + base[i]) * 0x9E3779B1u;
        suma += (mezcla ^ (mezcla >> 15)) * 0x85EBCA6Bu;
    }
    return suma;
}

static void ejecutar(char *programa) {
    static char *punteros[PUNTEROS];
    int hay_monton = 0;
    for (char *orden = strtok(programa, ";"); orden != NULL; orden = strtok(NULL, ";")) {
        int cual = orden[1] - '0';
        char *resto = orden + 3;
        switch (orden[0]) {
        case 'p':
            punteros[cual] = malloc((size_t)atol(resto));
            hay_monton = 1;
            decir_numero("p %lx ", (unsigned long)((unsigned char *)punteros[cual] - base));
            break;
        case 'f':
            free(punteros[cual]);
            decir("f ");
            break;
        case 'c': {
            size_t bytes = strlen(resto) / 2;
            for (size_t i = 0; i < bytes; i++) {
                unsigned octeto;
                sscanf(resto + 2 * i, "%2x", &octeto);
                ((volatile char *)punteros[cual])[i] = (char)octeto;
            }
            ((volatile char *)punteros[cual])[bytes] = '\0';
            decir("c ");
            break;
        }
        case 'i':
            decir("i ");
            for (volatile unsigned char *c = (unsigned char *)punteros[cual]; *c != 0; c++)
                decir_numero("%02lx", *c);
            decir(" ");
            break;
        case '=':
            punteros[cual] = punteros[resto[0] - '0'];
            decir("= ");
            break;
        }
        decir_numero("%08lx\n", hay_monton ? huella() : 0);
    }
    decir("fin\n");
}

/* La clave de las listas se lee de un bloque recién liberado, en un hijo aparte. */
static void presentar(void) {
    decir_numero("base %lx\n", (unsigned long)base);
    pid_t hijo = fork();
    if (hijo == 0) {
        volatile uint64_t *bloque = malloc(24);
        free((void *)bloque);
        decir_numero("clave %lx\n", bloque[1]);
        _exit(0);
    }
    waitpid(hijo, NULL, 0);
}

int main(void) {
    struct rlimit sin_volcado = {0, 0};
    setrlimit(RLIMIT_CORE, &sin_volcado);
    mallopt(-1, 0); /* prepara el asignador, y con él la clave, sin pedir memoria */
    base = sbrk(0);

    size_t leidos = 0;
    for (ssize_t n; (n = read(0, entrada + leidos, sizeof entrada - 1 - leidos)) > 0;) leidos += (size_t)n;
    presentar();

    for (char *linea = entrada; *linea != '\0';) {
        char *final = strchr(linea, '\n');
        if (final != NULL) *final = '\0';
        int errores[2];
        if (pipe(errores) != 0) return 2;
        pid_t hijo = fork();
        if (hijo == 0) {
            dup2(errores[1], 2);
            ejecutar(linea);
            _exit(0);
        }
        close(errores[1]);
        int estado;
        waitpid(hijo, &estado, 0);
        char mensaje[256] = "";
        ssize_t n = read(errores[0], mensaje, sizeof mensaje - 1);
        close(errores[0]);
        if (n > 0 && mensaje[n - 1] == '\n') mensaje[n - 1] = '\0';
        if (WIFSIGNALED(estado)) {
            decir(WTERMSIG(estado) == SIGABRT ? "SIGABRT " : WTERMSIG(estado) == SIGSEGV ? "SIGSEGV " : "OTRA ");
            decir(mensaje);
            decir("\n");
        }
        if (final == NULL) break;
        linea = final + 1;
    }
    return 0;
}
