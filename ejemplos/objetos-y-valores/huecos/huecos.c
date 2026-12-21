#include <stddef.h>
#include <stdio.h>

struct ficha {
    char a;
    double b;
    char c;
};

int main(void) {
    printf("a en %zu, b en %zu, c en %zu\n", offsetof(struct ficha, a), offsetof(struct ficha, b),
           offsetof(struct ficha, c));
    printf("sizeof: %zu\n", sizeof(struct ficha));
}
