#include <assert.h>
#include <stdio.h>

// region: descontar
int descontar(int saldo, int gasto) {
    assert(gasto <= saldo);
    return saldo - gasto;
}
// endregion

int main(void) {
    setvbuf(stdout, NULL, _IONBF, 0);
    // region: usar
    printf("quedan %d\n", descontar(100, 30));
    printf("quedan %d\n", descontar(100, 300));
    // endregion
}
