#define __STDC_WANT_LIB_EXT1__ 1
#include <stdio.h>
#include <string.h>

int main(void) {
#ifdef __STDC_LIB_EXT1__
    printf("anexo K, versión %ld\n", __STDC_LIB_EXT1__);
#else
    printf("sin anexo K\n");
#endif
#ifdef __STDC_NO_THREADS__
    printf("sin hilos\n");
#else
    printf("con hilos\n");
#endif
}
