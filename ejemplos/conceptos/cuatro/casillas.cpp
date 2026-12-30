#include <concepts>
#include <print>
#include <vector>

template <typename L>
concept DeEnteros = requires(L l) {
    { l[0] } -> std::same_as<int>;
};

template <typename L>
concept DeEnterosDeVerdad = requires(L l) {
    { l[0] } -> std::same_as<int&>;
};

int main() {
    using Lista = std::vector<int>;
    std::println("{} {}", DeEnteros<Lista>, DeEnterosDeVerdad<Lista>);
#ifdef EXIGIR
    static_assert(DeEnteros<Lista>);
#endif
}
