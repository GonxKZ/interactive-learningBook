#include <cstdio>

// region: constante
constexpr int descontar(int saldo, int gasto) [[pre: gasto <= saldo]] { return saldo - gasto; }

int main() {
#ifdef CONSTANTE
    constexpr int queda = descontar(100, 300);
#else
    int queda = descontar(100, 300);
#endif
    std::printf("quedan %d\n", queda);
}
// endregion
