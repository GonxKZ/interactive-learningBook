#include <string>
#include <type_traits>

template <typename T>
std::size_t ocupa(T const& x) {
    if constexpr (std::is_arithmetic_v<T>) return sizeof(x);
    return x.size() * sizeof(x[0]);
}

int main() { ocupa(7); }
