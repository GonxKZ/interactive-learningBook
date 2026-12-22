#include <stdint.h>
#include <stdio.h>

int turno = 7;
int caja[4] = {10, 20, 30, 35};

int main(void) {
    int *p = caja + 4;
    int *q = &turno;
    if ((uintptr_t)p == (uintptr_t)q) {
        *p = 40;
        printf("*p = %d, *q = %d\n", *p, *q);
    }
}
