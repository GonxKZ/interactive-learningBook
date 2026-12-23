#include <print>
#include <utility>

int main() {
    int deuda = -1;
    unsigned saldo = 0;
    std::println("{}", -1 < 0u);
    std::println("{}", deuda < saldo);
    std::println("{}", std::cmp_less(deuda, saldo));
}
