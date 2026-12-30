#include <print>
#include <stdexcept>
#include <string>
#include <variant>

struct Fragil {
    Fragil() = default;
    Fragil(Fragil const&) { throw std::runtime_error("no se ha podido copiar"); }
};

int main() {
    std::variant<std::string, Fragil> v = "hola";
    Fragil fragil;
    try {
        v.emplace<Fragil>(fragil);
    } catch (std::runtime_error const& e) {
        std::println("{}", e.what());
    }
    std::println("sin valor: {}", v.valueless_by_exception());
    std::println("index es npos: {}", v.index() == std::variant_npos);
    try {
        std::visit([](auto const&) {}, v);
    } catch (std::bad_variant_access const& e) {
        std::println("{}", e.what());
    }
}
