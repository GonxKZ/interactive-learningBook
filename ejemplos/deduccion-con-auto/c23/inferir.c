#include <stdio.h>

int main(void) {
    auto x = 1.5;
    int notas[3] = {4, 6, 8};
    auto p = notas;
    auto letra = 'a';
    printf("%zu %zu %zu\n", sizeof x, sizeof p, sizeof letra);
}
