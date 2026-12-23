#include <memory>
#include <print>
#include <string>
#include <type_traits>
#include <vector>

int main() {
    std::println("{}", std::is_const_v<int const&>);
    std::println("{}", std::is_class_v<std::string&>);
    std::println("{} {}", std::is_integral_v<char>, std::is_integral_v<bool>);
    std::println("{}", std::is_same_v<char, signed char>);

    using Punteros = std::vector<std::unique_ptr<int>>;
    std::println("{}", std::is_copy_constructible_v<Punteros>);
#ifdef COPIAR
    Punteros uno;
    Punteros otro = uno;
#endif
}
