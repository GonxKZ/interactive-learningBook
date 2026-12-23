#include <stdio.h>

void cuenta(int notas[7]) {
    printf("%zu\n", _Countof notas);
}

int main(void) {
    int notas[7] = { 0 };
    printf("%zu\n", _Countof notas);
    cuenta(notas);
}
