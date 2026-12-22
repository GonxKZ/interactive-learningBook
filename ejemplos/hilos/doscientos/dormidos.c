#include <pthread.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static void *duerme(void *) {
    pause();
    return nullptr;
}

static void mira(const char *cuando) {
    char linea[128];
    FILE *f = fopen("/proc/self/status", "r");
    if (f == nullptr) return;
    printf("%s\n", cuando);
    while (fgets(linea, sizeof linea, f) != nullptr)
        if (strncmp(linea, "VmSize", 6) == 0 || strncmp(linea, "VmRSS", 5) == 0 || strncmp(linea, "Threads", 7) == 0)
            printf("    %s", linea);
    fclose(f);
}

int main(void) {
    mira("antes");
    for (int i = 0; i < 200; i++) {
        pthread_t h;
        if (pthread_create(&h, nullptr, duerme, nullptr) != 0) return 1;
    }
    sleep(1);
    mira("con doscientos hilos más, dormidos");
    return 0;
}
