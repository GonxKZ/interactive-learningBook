#include <stdio.h>

#define TIPO(x) _Generic((x), \
    char: "char",             \
    int: "int",               \
    double: "double",         \
    default: "otro")

struct medida {
    int clase;
    union { int entero; double real; };
};

_Static_assert(sizeof(int) >= 4, "hacen falta 32 bits");

int main(void) {
    char c = 'a';
    struct medida m = { .clase = 1, .real = 2.5 };
    printf("%s %s %s\n", TIPO(c), TIPO(c + 1), TIPO(m.real));
}
