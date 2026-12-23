#include <print>
#include <string>
#include <type_traits>

template <typename T>
std::size_t ocupa(T const& x) {
    if constexpr (std::is_arithmetic_v<T>)
        return sizeof(x);
    else
        return x.size() * sizeof(x[0]);
}

int main() {
    std::println("{}", ocupa(std::string("hola")));
    std::println("{}", ocupa(7));
}
