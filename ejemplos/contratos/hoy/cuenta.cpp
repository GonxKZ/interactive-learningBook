#include <cstdio>

// region: descontar
int descontar(const int saldo, int gasto)
    pre(gasto >= 0)
    pre(gasto <= saldo)
    post(queda: queda <= saldo)
{
    int resto = saldo - gasto;
    contract_assert(resto >= 0);
    return resto;
}
// endregion

int main() { std::printf("quedan %d\n", descontar(100, 30)); }
