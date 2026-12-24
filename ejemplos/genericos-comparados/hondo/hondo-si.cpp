#include <print>

template <typename T>
struct Caja { T dentro; };

template <int n, typename T>
int hondo(T x) {
    if constexpr (n == 0) return 0;
    else return 1 + hondo<n - 1>(Caja<T>{x});
}

int main() { std::println("{}", hondo<5>(7)); }
