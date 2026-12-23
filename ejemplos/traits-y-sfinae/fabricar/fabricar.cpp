#include <print>
#include <type_traits>

template <typename T>
struct QuitarPuntero {
    using type = T;
};
template <typename T>
struct QuitarPuntero<T*> {
    using type = T;
};
template <typename T>
using QuitarPuntero_t = typename QuitarPuntero<T>::type;

static_assert(std::is_same_v<QuitarPuntero_t<int*>, int>);
static_assert(std::is_same_v<QuitarPuntero_t<int**>, int*>);
static_assert(std::is_same_v<QuitarPuntero_t<int>, int>);

static_assert(std::is_same_v<std::remove_reference_t<int const&>, int const>);
static_assert(std::is_same_v<std::remove_cvref_t<int const&>, int>);
static_assert(std::is_same_v<std::decay_t<int[3]>, int*>);
static_assert(std::is_same_v<std::conditional_t<(sizeof(long) > 4), long, long long>, long>);
static_assert(std::is_same_v<std::common_type_t<int, long, double>, double>);

template <typename A, typename B>
std::common_type_t<A, B> mayor(A a, B b) { return a < b ? b : a; }

int main() { std::println("{} {}", mayor(3, 2.5), mayor(7L, 2)); }
