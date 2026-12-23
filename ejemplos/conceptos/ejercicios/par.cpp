#include <concepts>
#include <print>

template <std::integral T>
bool par_a(T n) { return n % 2 == 0; }

template <typename T>
    requires std::integral<T>
bool par_b(T n) { return n % 2 == 0; }

template <typename T>
bool par_c(T n) requires std::integral<T> { return n % 2 == 0; }

bool par_d(std::integral auto n) { return n % 2 == 0; }

int main() {
    std::println("{} {} {} {}", par_a(4), par_b(4L), par_c(7u), par_d('b'));
}
