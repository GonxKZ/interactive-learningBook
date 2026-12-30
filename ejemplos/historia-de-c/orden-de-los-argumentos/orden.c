#include <stdio.h>

int turno(void) {
    static int n = 0;
    return ++n;
}

int main(void) {
    printf("%d %d\n", turno(), turno());
}
