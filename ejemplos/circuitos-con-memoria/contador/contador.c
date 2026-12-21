#include <stdio.h>

int main(void) {
    int q2 = 0, q1 = 0, q0 = 0;
    for (int flanco = 0; flanco < 10; flanco++) {
        printf("%d ", 4 * q2 + 2 * q1 + q0);
        int d0 = !q0;
        int d1 = q1 ^ q0;
        int d2 = q2 ^ (q1 & q0);
        q0 = d0;
        q1 = d1;
        q2 = d2;
    }
    printf("\n");
    return 0;
}
