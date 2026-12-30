#include <stdio.h>

const int LADOS = 3;
static int largo[LADOS] = { 3, 4, 5 };

int main(void) {
    printf("%d\n", largo[LADOS - 1]);
}
