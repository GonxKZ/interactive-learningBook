#include <dirent.h>
#include <pthread.h>
#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

static pthread_mutex_t cerrojo = PTHREAD_MUTEX_INITIALIZER;

static int cuantos_hilos(void) {
    int n = 0;
    DIR *d = opendir("/proc/self/task");
    for (struct dirent *e = readdir(d); e != nullptr; e = readdir(d)) n += e->d_name[0] != '.';
    closedir(d);
    return n;
}

// region: tres
static void *cierra_y_duerme(void *) {
    pthread_mutex_lock(&cerrojo);
    sleep(60);
    return nullptr;
}

static void *se_transforma(void *) {
    printf("antes de exec: %d hilos\n", cuantos_hilos());
    fflush(stdout);
    execl("/bin/sh", "sh", "-c", "echo \"después de exec: $(ls /proc/$$/task | wc -l) hilo\"", nullptr);
    return nullptr;
}

int main(void) {
    pthread_t h;
    pthread_create(&h, nullptr, cierra_y_duerme, nullptr);
    sleep(1);
    printf("el padre: %d hilos\n", cuantos_hilos());
    fflush(stdout);
    if (fork() == 0) {
        bool libre = pthread_mutex_trylock(&cerrojo) == 0;
        printf("el hijo: %d hilo, y el cerrojo está %s\n", cuantos_hilos(), libre ? "abierto" : "cerrado");
        fflush(stdout);
        _exit(0);
    }
    wait(nullptr);
    pthread_create(&h, nullptr, se_transforma, nullptr);
    pthread_join(h, nullptr);
    return 0;
}
// endregion
