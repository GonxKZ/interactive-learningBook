#include <stdio.h>

int poner(int *__restrict p, int *q) {
    *p = 1;
    *q = 2;
    return *p;
}

int main(void) {
    int a = 0, b = 0;
    printf("poner(&a, &b) da %d\n", poner(&a, &b));
    printf("poner(&a, &a) da %d", poner(&a, &a));
    printf(", y en a hay un %d\n", a);
}
