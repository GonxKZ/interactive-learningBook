/*
 * Lo que cuestan en esta máquina las tres cosas que cuenta el laboratorio, en nanosegundos: entrar en el
 * sistema y volver, mover un mensaje de 300 bytes y despertar a otro hilo. De cada una se hacen muchas
 * tandas y se escribe la mediana de las tandas y la más rápida.
 *
 *   gcc -O2 -Wall -Wextra -Werror -pthread -o costes costes.c
 */
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <time.h>
#include <unistd.h>

enum { TANDAS = 301, VECES = 2000, MENSAJE = 300 };

static void exigir(int cierto, const char *que)
{
    if (!cierto) {
        fprintf(stderr, "%s: %s\n", que, strerror(errno));
        exit(1);
    }
}

static double ahora(void)
{
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

static int comparar(const void *a, const void *b)
{
    const double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

static int vacia[2], llena[2], ida[2], vuelta[2];
static char bufer[MENSAJE];

/* Leer de una conexión en la que no hay nada: entrar, mirar y volver. */
static void nada_que_leer(void)
{
    exigir(read(vacia[1], bufer, MENSAJE) < 0 && errno == EAGAIN, "read");
}

/* Mandar un mensaje y leerlo: dos llamadas y dos copias. */
static void mandar_y_leer(void)
{
    exigir(write(llena[0], bufer, MENSAJE) == MENSAJE, "write");
    exigir(read(llena[1], bufer, MENSAJE) == MENSAJE, "read");
}

/* Despertar a otro hilo y que él nos despierte: dos cambios de hilo. */
static void ida_y_vuelta(void)
{
    exigir(write(ida[0], bufer, 1) == 1 && read(vuelta[1], bufer, 1) == 1, "ida y vuelta");
}

static void *contestar(void *nada)
{
    char uno;
    (void)nada;
    while (read(ida[1], &uno, 1) == 1) exigir(write(vuelta[0], &uno, 1) == 1, "write");
    return NULL;
}

static void medir(const char *nombre, void (*que)(void))
{
    static double tandas[TANDAS];
    for (int t = 0; t < TANDAS; t++) {
        const double empezo = ahora();
        for (int i = 0; i < VECES; i++) que();
        tandas[t] = (ahora() - empezo) / VECES;
    }
    qsort(tandas, TANDAS, sizeof tandas[0], comparar);
    printf("%s %.0f %.0f\n", nombre, tandas[TANDAS / 2], tandas[0]);
}

int main(void)
{
    int *pares[] = {vacia, llena, ida, vuelta};
    for (int i = 0; i < 4; i++) exigir(socketpair(AF_UNIX, SOCK_STREAM, 0, pares[i]) == 0, "socketpair");
    exigir(fcntl(vacia[1], F_SETFL, O_NONBLOCK) == 0, "O_NONBLOCK");
    pthread_t otro;
    exigir(pthread_create(&otro, NULL, contestar, NULL) == 0, "pthread_create");
    medir("nada-que-leer", nada_que_leer);
    medir("mandar-y-leer", mandar_y_leer);
    medir("ida-y-vuelta", ida_y_vuelta);
    return 0;
}
