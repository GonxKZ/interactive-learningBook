#include <stdio.h>

int main(void) {
    // En x86-64 son dos instrucciones: mov eax, 42 y ret.
    unsigned char bytes[] = {0xb8, 42, 0, 0, 0, 0xc3};
    int (*funcion)(void) = (int (*)(void))bytes;
    printf("%d\n", funcion());
}
