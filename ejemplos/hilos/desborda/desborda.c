#include <pthread.h>
#include <stdio.h>
#include <unistd.h>

static int baja(int n) {
    if (n < 0) return 0;
    volatile char relleno[1024];
    relleno[0] = (char)n;
    return baja(n + 1) + relleno[0];
}

static void *sin_fondo(void *) { return (void *)(long)baja(0); }

int main(void) {
    pthread_t hilo;
    puts("main sigue bien");
    fflush(stdout);
    pthread_create(&hilo, nullptr, sin_fondo, nullptr);
    sleep(1);
    puts("main ha acabado");
    return 0;
}
