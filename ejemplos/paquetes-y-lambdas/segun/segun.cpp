#include <print>
#include <string>
#include <variant>

template <typename... Fs>
struct Segun : Fs... {
    using Fs::operator()...;
};

int main() {
    Segun segun{
        [](int n) { std::println("un número, {}", n); },
        [](std::string const& s) { std::println("un texto, {}", s); },
    };
    segun(7);

    std::variant<int, std::string> v = "siete";
    std::visit(segun, v);
}
