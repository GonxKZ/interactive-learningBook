#include <stddef.h>
#include <stdio.h>

struct enemigo {
    char tipo;
    double peso;
    int vidas;
};

int main() {
    printf("peso en el %zu, vidas en el %zu, mide %zu\n",
           offsetof(struct enemigo, peso),
           offsetof(struct enemigo, vidas), sizeof(struct enemigo));
}
