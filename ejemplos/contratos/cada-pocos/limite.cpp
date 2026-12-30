#include <cstdio>
#include <experimental/contract>

int descontar(int saldo, int gasto) [[pre: gasto <= saldo]] { return saldo - gasto; }

// region: limite
void handle_contract_violation(const std::experimental::contract_violation& fallo) {
    static int vistas = 0;
    ++vistas;
    if (vistas <= 3) {
        std::printf("%d. no se cumple: %s\n", vistas, fallo.comment().data());
    } else if (vistas % 1000 == 0) {
        std::printf("y van %d\n", vistas);
    }
}
// endregion

int main() {
    int total = 0;
    for (int gasto = 0; gasto < 2600; ++gasto) total += descontar(100, gasto);
    std::printf("total %d\n", total);
}
