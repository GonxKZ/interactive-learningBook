#include <cstdio>

// region: descontar
int descontar(int saldo, int gasto)
    [[pre: gasto <= saldo]]
    [[post r: r >= 0]]
{
    return saldo - gasto;
}
// endregion

int main() {
    std::setvbuf(stdout, nullptr, _IONBF, 0);
    std::printf("quedan %d\n", descontar(100, 30));
    std::printf("quedan %d\n", descontar(100, 300));
}
