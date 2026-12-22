#include <time.h>

int main(void) {
    struct timespec t;
    for (int i = 0; i < 1000; i++) clock_gettime(CLOCK_MONOTONIC, &t);
}
