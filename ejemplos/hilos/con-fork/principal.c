#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

static void *sigue(void *) {
    sleep(1);
    system("grep -E 'State|Threads' /proc/$PPID/status");
    puts("y este hilo sigue escribiendo");
    return nullptr;
}

int main(void) {
    pthread_t h;
    pthread_create(&h, nullptr, sigue, nullptr);
    pthread_exit(nullptr);
}
