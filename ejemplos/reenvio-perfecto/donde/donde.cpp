#include <concepts>
#include <utility>

void mirar(int const*) {}

template <typename F, typename T>
void pasar(F f, T&& x) { f(std::forward<T>(x)); }

template <typename F, typename T>
    requires std::invocable<F, T>
void pasar_si_puede(F f, T&& x) { f(std::forward<T>(x)); }

int main() {
#ifdef DENTRO
    pasar(mirar, 0);
#else
    pasar_si_puede(mirar, 0);
#endif
}
