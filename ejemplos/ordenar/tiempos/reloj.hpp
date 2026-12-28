#pragma once
#include <ctime>

/** Nanosegundos de procesador que ha gastado este hilo. No cuenta los ratos en que estaba puesto otro programa. */
inline double nanosegundos() {
    timespec t;
    clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t);
    return 1e9 * static_cast<double>(t.tv_sec) + static_cast<double>(t.tv_nsec);
}
