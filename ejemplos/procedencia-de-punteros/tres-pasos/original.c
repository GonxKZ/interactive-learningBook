#include <stdint.h>
#include <stdio.h>

char q[1], p[1];

int main(void) {
    q[0] = 0;
    uintptr_t ip = (uintptr_t)(p + 1);
    uintptr_t iq = (uintptr_t)q;
    if (iq == ip) {
        *(char *)iq = 10;
        printf("%d\n", q[0]);
    }
}
