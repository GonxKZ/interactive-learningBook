#include <math.h>
#include <stdio.h>
#include <string.h>

int main(void) {
    double a = NAN;
    double b = a;
    printf("a == b da %d\n", a == b);
    printf("memcmp da %d\n", memcmp(&a, &b, sizeof a));
}
