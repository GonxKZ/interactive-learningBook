#include <fcntl.h>
#include <stdio.h>
#include <time.h>
#include <unistd.h>

int main(void) {
    char buf[4096];
    long total = 0;
    ssize_t n;
    struct timespec a, b;

    int fd = open("datos", O_RDONLY);
    clock_gettime(CLOCK_MONOTONIC, &a);
    // region: bucle
    while ((n = read(fd, buf, sizeof buf)) > 0) {
        total += n;
    }
    // endregion
    clock_gettime(CLOCK_MONOTONIC, &b);
    double ms = (b.tv_sec - a.tv_sec) * 1e3 + (b.tv_nsec - a.tv_nsec) / 1e6;
    printf("%ld bytes en %.1f ms\n", total, ms);
}
