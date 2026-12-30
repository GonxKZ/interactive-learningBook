#include <assert.h>
#include <stdio.h>

// region: cobrar
int caja = 0;

int cobrar(int importe) {
    caja += importe;
    return caja;
}

int main(void) {
    assert(cobrar(30) > 0);
    assert(cobrar(12) > 0);
    printf("en la caja hay %d\n", caja);
}
// endregion
