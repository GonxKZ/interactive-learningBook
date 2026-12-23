#include <stdint.h>
#include <time.h>

int64_t ahora(void);

int64_t sin_usar(int n) {
    int64_t antes = ahora();
    int suma = 0;
    for (int i = 0; i < n; i++)
        suma += i * i;
    return ahora() - antes;
}

int64_t usando(int n) {
    int64_t antes = ahora();
    int suma = 0;
    for (int i = 0; i < n; i++)
        suma += i * i;
    __asm__ volatile("" : : "r"(suma));
    return ahora() - antes;
}
