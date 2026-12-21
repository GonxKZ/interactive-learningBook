#include <stdio.h>
#include <string.h>

struct particula {
    char color;
    int x;
};

static void mostrar(const char *rotulo, const void *donde, size_t cuantos) {
    const unsigned char *byte = donde;
    printf("%s", rotulo);
    for (size_t i = 0; i < cuantos; i++) {
        printf(" %02x", byte[i]);
    }
    printf("\n");
}

// region: dos
int main(void) {
    struct particula a, b;
    memset(&a, 0x00, sizeof a);
    memset(&b, 0xaa, sizeof b);
    a.color = 'r';
    a.x = 7;
    b.color = 'r';
    b.x = 7;

    printf("sizeof: %zu\n", sizeof a);
    mostrar("a:", &a, sizeof a);
    mostrar("b:", &b, sizeof b);
    printf("mismos miembros: %d\n", a.color == b.color && a.x == b.x);
    printf("mismos bytes: %d\n", memcmp(&a, &b, sizeof a) == 0);
}
// endregion
