#include <stdio.h>
#include <stdlib.h>
#include <sys/resource.h>

// region: main
int main(void) {
    struct rusage antes, despues;
    getrusage(RUSAGE_SELF, &antes);
    for (int i = 0; i < 1000000; i++) {
        char *volatile p = malloc(100);
        p[0] = 1;
        free(p);
    }
    getrusage(RUSAGE_SELF, &despues);
    fprintf(stderr, "fallos de página: %ld\n", despues.ru_minflt - antes.ru_minflt);
}
// endregion
