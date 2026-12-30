#include <print>
#include <type_traits>
#include <vector>

template <typename T>
std::size_t ocupa(T const& x) {
    if constexpr (std::is_arithmetic_v<T>) return sizeof(x);
#ifdef ARREGLO
    else if constexpr (std::is_same_v<T, std::vector<bool>>) return (x.size() + 7) / 8;
#endif
    else return x.size() * sizeof(x[0]);
}

int main() {
    std::vector<bool> luces(16);
    std::println("{}", ocupa(luces));
}
