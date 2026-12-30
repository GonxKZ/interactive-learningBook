#include <format>
#include <print>
#include <string>

template <typename T>
struct Etiqueta {
    static std::string de(T const& x) { return std::format("«{}»", x); }
};

template <>
struct Etiqueta<bool> {
    static std::string de(bool x) { return x ? "sí" : "no"; }
    static std::string pregunta() { return "¿sí o no?"; }
};

int main() {
    std::println("{} {}", Etiqueta<int>::de(7), Etiqueta<bool>::de(true));
    std::println("{}", Etiqueta<bool>::pregunta());
}
