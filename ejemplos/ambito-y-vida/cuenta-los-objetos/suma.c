#include <stdio.h>

int x = 10;

void suma(int n) {
    int x = n;
    if (n > 1) suma(n - 1);
    printf("%d ", x);
}

int main(void) {
    suma(3);
    suma(1);
    printf("%d\n", x);
}
