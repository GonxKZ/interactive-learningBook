#include <stdio.h>
#include <sys/syscall.h>
#include <time.h>
#include <unistd.h>

[[gnu::noinline]] static long nada(void) {
    __asm__(""); // para que el compilador no borre la llamada
    return 0;
}
static long padre(void) { return syscall(SYS_getppid); }
static long hora(void) {
    struct timespec t;
    return clock_gettime(CLOCK_MONOTONIC, &t);
}
static long hora_en_el_nucleo(void) {
    struct timespec t;
    return syscall(SYS_clock_gettime, CLOCK_MONOTONIC, &t);
}

// region: ns
static double ns(long (*que)(void)) {
    double menor = 1e9;
    for (int tanda = 0; tanda < 200; tanda++) {
        struct timespec a, b;
        clock_gettime(CLOCK_MONOTONIC, &a);
        for (int i = 0; i < 10000; i++) que();
        clock_gettime(CLOCK_MONOTONIC, &b);
        double una = ((b.tv_sec - a.tv_sec) * 1e9 + (b.tv_nsec - a.tv_nsec)) / 10000;
        if (una < menor) menor = una;
    }
    return menor;
}
// endregion

int main(void) {
    printf("%6.1f ns  una función vacía\n", ns(nada));
    printf("%6.1f ns  getppid\n", ns(padre));
    printf("%6.1f ns  clock_gettime\n", ns(hora));
    printf("%6.1f ns  clock_gettime, obligándolo a entrar\n", ns(hora_en_el_nucleo));
}
