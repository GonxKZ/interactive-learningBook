#include <print>

template <int N>
struct Factorial {
    static constexpr long valor = N * Factorial<N - 1>::valor;
};
template <>
struct Factorial<1> {
    static constexpr long valor = 1;
};

constexpr long factorial(int n) {
    long r = 1;
    for (int i = 2; i <= n; ++i) r *= i;
    return r;
}

int main() {
    static_assert(Factorial<10>::valor == 3'628'800);
    static_assert(factorial(10) == 3'628'800);
    std::println("{} {}", Factorial<10>::valor, factorial(10));
}
