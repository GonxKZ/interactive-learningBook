#include <limits.h>
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[]) {
    int divisor = argc > 1 ? atoi(argv[1]) : 1;
    fprintf(stderr, "%d entre %d\n", INT_MIN, divisor);
    printf("da %d\n", INT_MIN / divisor);
}
