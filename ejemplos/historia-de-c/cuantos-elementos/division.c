#include <stdio.h>

void cuenta(int notas[7]) {
    printf("%zu\n", sizeof notas / sizeof notas[0]);
}

int main(void) {
    int notas[7] = { 0 };
    printf("%zu\n", sizeof notas / sizeof notas[0]);
    cuenta(notas);
}
