#include <linux/futex.h>
#include <pthread.h>
#include <stdatomic.h>
#include <stdio.h>
#include <sys/syscall.h>
#include <time.h>
#include <unistd.h>

static atomic_uint listo = 0;

static double gastado(void) {
    struct timespec t;
    clock_gettime(CLOCK_PROCESS_CPUTIME_ID, &t);
    return (double)t.tv_sec + (double)t.tv_nsec / 1e9;
}

// region: esperas
static void *girando(void *) {
    while (atomic_load(&listo) == 0) ;
    return nullptr;
}

static void *durmiendo(void *) {
    while (atomic_load(&listo) == 0)
        syscall(SYS_futex, &listo, FUTEX_WAIT_PRIVATE, 0, nullptr, nullptr, 0);
    return nullptr;
}

static void avisa(void) {
    atomic_store(&listo, 1);
    syscall(SYS_futex, &listo, FUTEX_WAKE_PRIVATE, 1, nullptr, nullptr, 0);
}
// endregion

static void prueba(const char *como, void *(*espera)(void *)) {
    pthread_t h;
    atomic_store(&listo, 0);
    double antes = gastado();
    pthread_create(&h, nullptr, espera, nullptr);
    sleep(1);
    avisa();
    pthread_join(h, nullptr);
    printf("un segundo esperando, %-10s %.2f s de procesador\n", como, gastado() - antes);
}

int main(void) {
    prueba("girando:", girando);
    prueba("durmiendo:", durmiendo);
    return 0;
}
