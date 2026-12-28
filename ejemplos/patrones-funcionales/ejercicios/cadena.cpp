#include <charconv>
#include <expected>
#include <print>
#include <string>
#include <string_view>

using Marca = std::expected<int, std::string>;

Marca numero(std::string_view t) {
    int n = 0;
    const auto [fin, error] = std::from_chars(t.data(), t.data() + t.size(), n);
    if (error != std::errc{} || fin != t.data() + t.size())
        return std::unexpected{std::string{t} + " no es un número"};
    return n;
}
Marca posible(int minutos) {
    if (minutos < 25) return std::unexpected{"nadie corre tanto"};
    return minutos;
}
Marca por_km(int minutos) { return minutos * 60 / 10; }

// region: antes
Marca antes(std::string_view t) {
    const auto n = numero(t);
    if (!n) return std::unexpected{"línea mala: " + n.error()};
    const auto m = posible(*n);
    if (!m) return std::unexpected{"línea mala: " + m.error()};
    const auto r = por_km(*m);
    if (!r) return std::unexpected{"línea mala: " + r.error()};
    return r;
}
// endregion

// region: despues
Marca despues(std::string_view t) {
    return numero(t).and_then(posible).and_then(por_km).transform_error(
        [](const std::string& e) { return "línea mala: " + e; });
}
// endregion

int main() {
    for (const char* t : {"52", "12", "abandona"}) {
        const auto a = antes(t), b = despues(t);
        if (a != b) return 1;
        std::println("{:<9} {}", t, b ? std::to_string(*b) : b.error());
    }
}
