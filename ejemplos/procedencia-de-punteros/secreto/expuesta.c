#include <stdint.h>
#include <stdio.h>

void ajena(uintptr_t donde);

int main(void) {
    int secreto = 5;
    int vecina = 7;
    uintptr_t donde = (uintptr_t)&vecina + DISTANCIA;
    if (donde == (uintptr_t)&secreto) {
        ajena(donde);
        printf("secreto=%d\n", secreto);
    } else {
        puts("no está ahí");
    }
}
