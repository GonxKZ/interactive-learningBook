#include <stdio.h>

static const int LADOS = 3;
static int largo[LADOS];

int main(void) {
    printf("%zu\n", sizeof largo / sizeof largo[0]);
}
