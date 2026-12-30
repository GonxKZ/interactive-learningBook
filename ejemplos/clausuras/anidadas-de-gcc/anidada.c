#include <stdio.h>

int dos_veces(int (*f)(void)) {
    f();
    return f();
}

int main(void) {
    int n = 3;
    int suma(void) {
        n = n + 1;
        return n;
    }
    printf("%d\n", dos_veces(suma));
}
