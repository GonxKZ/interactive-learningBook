#include <stdint.h>
#include <stdio.h>

// region: dos
struct con_puntero {
    struct con_puntero *vecina;
    int x, v;
};

struct con_indice {
    uint32_t vecina;
    int x, v;
};
// endregion

int main(void) {
    printf("con puntero: %zu bytes\n", sizeof(struct con_puntero));
    printf("con índice:  %zu bytes\n", sizeof(struct con_indice));
}
