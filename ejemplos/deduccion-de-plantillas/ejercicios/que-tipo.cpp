#include <optional>
#include <tuple>
#include <type_traits>
#include <vector>

template <typename A, typename B>
constexpr bool es = std::is_same_v<A, B>;

int main() {
    std::vector notas{7, 9};
    std::vector a{notas};
    std::vector b{notas, notas};
    std::vector c{&notas};
    std::optional d{std::optional{7}};
    std::tuple e{std::tuple{7, 'x'}};
    std::tuple f{notas, 7};

    static_assert(es<decltype(a), std::vector<int>>);
    static_assert(es<decltype(b), std::vector<std::vector<int>>>);
    static_assert(es<decltype(c), std::vector<std::vector<int>*>>);
    static_assert(es<decltype(d), std::optional<int>>);
    static_assert(es<decltype(e), std::tuple<int, char>>);
    static_assert(es<decltype(f), std::tuple<std::vector<int>, int>>);
}
