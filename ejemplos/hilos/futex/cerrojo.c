#include <pthread.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static pthread_mutex_t cerrojo = PTHREAD_MUTEX_INITIALIZER;
static long contador = 0;

static void *lo_tiene_un_rato(void *) {
    pthread_mutex_lock(&cerrojo);
    usleep(200000);
    pthread_mutex_unlock(&cerrojo);
    return nullptr;
}

int main(int argc, char *argv[]) {
    if (argc > 1 && strcmp(argv[1], "compiten") == 0) {
        pthread_t h;
        pthread_create(&h, nullptr, lo_tiene_un_rato, nullptr);
        pthread_detach(h);
        usleep(100000);
        pthread_mutex_lock(&cerrojo);
        contador++;
        pthread_mutex_unlock(&cerrojo);
    } else {
        for (int i = 0; i < 1000000; i++) {
            pthread_mutex_lock(&cerrojo);
            contador++;
            pthread_mutex_unlock(&cerrojo);
        }
    }
    printf("contador: %ld\n", contador);
    return 0;
}
