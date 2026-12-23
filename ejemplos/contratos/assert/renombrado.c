#include <assert.h>
#include <stdio.h>

// region: renombrado
int descontar(int disponible, int gasto) {
    assert(gasto <= saldo);
    return disponible - gasto;
}
// endregion

int main(void) {
    printf("quedan %d\n", descontar(100, 30));
}
