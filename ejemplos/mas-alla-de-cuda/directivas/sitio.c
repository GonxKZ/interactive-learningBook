#include <omp.h>
#include <stdio.h>

enum { N = 1000000 };
static float a[N], b[N], c[N];

int main(void) {
    for (int i = 0; i < N; i++) a[i] = i, b[i] = 2 * i;

    // region: bucle
    #pragma omp target teams distribute parallel for \
                map(to: a, b) map(from: c)
    for (int i = 0; i < N; i++) c[i] = a[i] + b[i];
    // endregion

    // region: donde
    int en_la_cpu;
    #pragma omp target map(from: en_la_cpu)
    en_la_cpu = omp_is_initial_device();
    // endregion

    int mal = 0;
    for (int i = 0; i < N; i++) mal += c[i] != a[i] + b[i];
    printf("sumas mal: %d\n", mal);
    printf("GPU que ve OpenMP: %d\n", omp_get_num_devices());
    printf("el bucle ha ido a la %s\n", en_la_cpu ? "CPU" : "GPU");
}
