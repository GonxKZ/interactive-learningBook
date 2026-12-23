#include <cstdio>

// region: apuntar
int consultas = 0;

bool hay_saldo(int saldo, int gasto) {
    ++consultas;
    return gasto <= saldo;
}

int descontar(int saldo, int gasto) [[pre: hay_saldo(saldo, gasto)]] { return saldo - gasto; }
// endregion

int main() {
    descontar(100, 30);
    descontar(70, 20);
    descontar(50, 50);
    std::printf("consultas: %d\n", consultas);
}
