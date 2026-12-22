#include <stdint.h>
#include <stdio.h>

void ajena(uintptr_t donde);

int main(void) {
    int secreto = 5;
    int vecina = 7;
    ajena((uintptr_t)&vecina + DISTANCIA);
    printf("secreto=%d\n", secreto);
}
