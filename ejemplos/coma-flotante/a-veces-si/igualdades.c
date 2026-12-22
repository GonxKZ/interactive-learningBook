#include <stdio.h>

int main(void) {
    int a = 0.1 + 0.2 == 0.3;
    int b = 0.1 + 0.3 == 0.4;
    int c = 0.1 + 0.7 == 0.8;
    int d = 0.5 + 0.25 == 0.75;
    printf("0.1 + 0.2 == 0.3   %d\n", a);
    printf("0.1 + 0.3 == 0.4   %d\n", b);
    printf("0.1 + 0.7 == 0.8   %d\n", c);
    printf("0.5 + 0.25 == 0.75 %d\n", d);
    printf("se cumplen %d\n", a + b + c + d);
}
