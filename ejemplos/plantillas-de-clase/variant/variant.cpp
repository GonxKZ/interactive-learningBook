#include <cstdint>
#include <print>
#include <string>
#include <variant>

void bytes(std::variant<std::int32_t, double> const& v) {
    auto const* p = reinterpret_cast<unsigned char const*>(&v);
    for (std::size_t i = 0; i < sizeof v; ++i) std::print("{:02x}{}", p[i], i == 7 ? "  " : " ");
    std::println(" index {}", v.index());
}

int main() {
    static std::variant<std::int32_t, double> v = 7;
    bytes(v);
    v = 1.5;
    bytes(v);
    v = 9;
    bytes(v);

    std::println("{} {} {}", sizeof(std::variant<int, char>), sizeof(std::variant<int, double>),
                 sizeof(std::variant<char, std::string>));
}
