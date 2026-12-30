#include <print>

consteval int siempre(unsigned n) {
    if (n == 0) throw "0 no tiene logaritmo";
    int cuenta = 0;
    while (n >>= 1) ++cuenta;
    return cuenta;
}

constexpr int depende(unsigned n) {
    if (n == 0) throw "0 no tiene logaritmo";
    int cuenta = 0;
    while (n >>= 1) ++cuenta;
    return cuenta;
}

static_assert(siempre(1) == 0 && siempre(1024) == 10);
static_assert(depende(1023) == 9);

int main(int argc, char**) {
    int casillas[siempre(4096)]{};
    std::println("{} {}", sizeof casillas / 4, depende(argc + 7u));
}
