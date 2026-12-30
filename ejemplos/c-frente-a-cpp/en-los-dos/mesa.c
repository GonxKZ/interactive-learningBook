#include <stdio.h>

int mesa[99];

int main(void) {
    struct mesa { int sillas; };
    printf("%zu\n", sizeof(mesa));
}
