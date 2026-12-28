// La línea 12 es de llvm/ADT/STLExtras.h, de LLVM 21.1.8.
// Licencia Apache 2.0 con la excepción de LLVM.
#include <print>
#include <ranges>
#include <tuple>
#include <vector>

template <typename Pred, typename R1, typename R2>
bool all_of_zip(Pred P, R1&& a, R2&& b) {
    auto z = std::views::zip(a, b);
    for (auto it = z.begin(); it != z.end(); ++it) {
        if (!std::apply([&](auto &&...args) { return P(args...); }, *it))
            return false;
    }
    return true;
}

int main() {
    std::vector a{1, 2, 3}, b{4, 5, 6};
    std::println("{}", all_of_zip([](int x, int y) { return x < y; }, a, b));
}
