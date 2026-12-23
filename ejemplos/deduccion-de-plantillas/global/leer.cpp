#include <charconv>
#include <print>
#include <string_view>

template <typename T>
T leer(std::string_view texto) {
    T n{};
    std::from_chars(texto.data(), texto.data() + texto.size(), n);
    return n;
}

int main() {
    auto edad = leer<int>("41");
    std::println("{}", edad);
#ifdef SIN_DECIRLO
    int otra = leer("41");
#endif
}
