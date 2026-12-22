#include <pthread.h>
#include <stdio.h>
#include <unistd.h>

static char *sitio[2];

static void *donde(void *cual) {
    char local = 0;
    sitio[*(int *)cual] = &local;
    sleep(1);
    return nullptr;
}

int main(void) {
    pthread_t a, b;
    int cero = 0, uno = 1;
    pthread_create(&a, nullptr, donde, &cero);
    usleep(100000);
    pthread_create(&b, nullptr, donde, &uno);
    usleep(100000);
    printf("la local del primer hilo:  %p\n", (void *)sitio[0]);
    printf("la local del segundo hilo: %p\n", (void *)sitio[1]);
    printf("de una a otra hay %td bytes\n", sitio[0] - sitio[1]);
    pthread_join(a, nullptr);
    pthread_join(b, nullptr);
    return 0;
}
