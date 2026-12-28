#include <print>
#include <string>
#include <type_traits>

template <typename T>
std::size_t ocupa(T const& x) {
    if (std::is_arithmetic_v<T>)
        return sizeof(x);
    else
        return x.size() * sizeof(x[0]);
}

int main() {
    std::println("{}", ocupa(std::string("hola")));
#ifdef NUMERO
    std::println("{}", ocupa(7));
#endif
}
