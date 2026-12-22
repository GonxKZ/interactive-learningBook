#include <stdio.h>

int *mala(void) {
    int x = 42;
    return &x;
}

int main(void) {
    int *p = mala();
    printf("%d\n", *p);
}
