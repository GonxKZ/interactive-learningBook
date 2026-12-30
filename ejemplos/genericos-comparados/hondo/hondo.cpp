#include <print>

template <typename T>
struct Caja { T dentro; };

template <typename T>
int hondo(int n, T x) {
    if (n == 0) return 0;
    return 1 + hondo(n - 1, Caja<T>{x});
}

int main() { std::println("{}", hondo(5, 7)); }
