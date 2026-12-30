#include <print>

int doble(int n) { return 2 * n; }
double doble(double n) { return 2 * n; }

template <typename F>
void aplicar(F f) { std::println("{} {}", f(7), f(2.5)); }

int main() {
    aplicar([](auto n) { return doble(n); });
#ifdef SUELTA
    aplicar(doble);
#endif
}
