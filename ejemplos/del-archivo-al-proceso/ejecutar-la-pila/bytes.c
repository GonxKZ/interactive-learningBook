#include <stdio.h>

int main(void) {
    unsigned char bytes[] = {0xb8, 42, 0, 0, 0, 0xc3};  // mov eax, 42 y ret
    int (*funcion)(void) = (int (*)(void))bytes;
    printf("%d\n", funcion());
}
