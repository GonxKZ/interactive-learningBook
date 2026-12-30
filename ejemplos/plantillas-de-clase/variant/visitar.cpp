#include <print>
#include <string>
#include <variant>

template <typename... Funciones>
struct Segun : Funciones... {
    using Funciones::operator()...;
};

int main() {
    for (std::variant<int, std::string> v : {std::variant<int, std::string>{7}, {"siete"}}) {
        std::visit(Segun{
                       [](int n) { std::println("un número, {}", n); },
                       [](std::string const& s) { std::println("un texto de {} letras", s.size()); },
                   },
                   v);
    }
    std::variant<int, std::string> v = 7;
    try {
        std::get<std::string>(v);
    } catch (std::bad_variant_access const& e) {
        std::println("{}", e.what());
    }
}
