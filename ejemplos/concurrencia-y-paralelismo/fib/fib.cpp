// La suma recursiva del MIT, con las tareas de OpenMP.
#include <array>
#include <atomic>
#include <print>
#ifdef _OPENMP
#include <omp.h>
int quien() { return omp_get_thread_num(); }
#else
int quien() { return 0; }
#endif

std::array<std::atomic<int>, 4> hechas;

// region: fib
long fib(int n) {
    if (n < 2) return n;
    // Con números pequeños no compensa repartir.
    if (n < 20) return fib(n - 1) + fib(n - 2);
    long una, otra;
    #pragma omp task shared(una)
    {
        hechas[quien()]++;
        una = fib(n - 1);
    }
    otra = fib(n - 2);
    #pragma omp taskwait
    return una + otra;
}

int main() {
    long total = 0;
    #pragma omp parallel num_threads(4)
    #pragma omp single
    total = fib(32);
    // endregion
    std::println("fib(32) = {}", total);
    int tareas = 0, manos = 0;
    for (auto& h : hechas) {
        tareas += h;
        if (h > 0) manos++;
    }
    std::println("{} tareas, hilos que las hicieron: {}", tareas, manos);
}
