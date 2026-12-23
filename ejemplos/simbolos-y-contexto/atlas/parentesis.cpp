#include <print>

template <typename T>
concept SePuedeSumar = requires(T a, T b) { a + b; };

struct Silla {};

int triple(int n);

int main() {
    int a(2);
    std::println("{}", (a + 1) * 2);
    std::println("{}", triple(a));
    std::println("{}", (int)3.9);

    decltype(a) copia = a;
    decltype((a)) alias = a;
    alias = 8;
    std::println("{} {}", a, copia);

    std::println("{} {}", SePuedeSumar<int>, SePuedeSumar<Silla>);
}

int triple(int n) { return 3 * n; }
