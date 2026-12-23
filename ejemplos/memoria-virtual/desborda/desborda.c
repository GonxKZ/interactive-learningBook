#include <stdio.h>
#include <stdlib.h>

int main(void) {
    char *p = malloc(10);
    for (long i = 1; i <= 1000000000; i *= 10) {
        fprintf(stderr, "escribo en p[%ld]\n", i);
        p[i] = 1;
    }
    return 0;
}
