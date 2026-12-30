#define _GNU_SOURCE
#include "corutina.h"
#include <errno.h>
#include <pthread.h>

// region: apunta
static void apunta(void *) {
    errno = 1;
    cede(0);
    errno = 2;                   // quien la ha hecho seguir es otro hilo
    cede(0);
}
// endregion

// region: hilos
static void *segundo(void *c) {
    errno = 0;
    sigue(c);
    printf("en el segundo hilo, errno vale %d\n", errno);
    return NULL;
}

int main(void) {
    corutina *c = crea(apunta, NULL);
    sigue(c);
    printf("en el primer hilo, errno vale %d\n", errno);

    pthread_t hilo;
    pthread_create(&hilo, NULL, segundo, c);
    pthread_join(hilo, NULL);
    printf("en el primer hilo, errno vale %d\n", errno);
}
// endregion
