#include <pthread.h>
#include <stdio.h>
#include <unistd.h>

static int x = 1;
static thread_local int mia = 1;

static void *cambia(void *) {
    x = 2;
    mia = 2;
    chdir("/tmp");
    printf("el otro hilo: x vale %d, mia vale %d, soy el %d\n", x, mia, getpid());
    return nullptr;
}

int main(void) {
    char donde[256];
    pthread_t hilo;
    pthread_create(&hilo, nullptr, cambia, nullptr);
    pthread_join(hilo, nullptr);
    printf("main:         x vale %d, mia vale %d, soy el %d\n", x, mia, getpid());
    printf("main está en %s\n", getcwd(donde, sizeof donde));
    return 0;
}
