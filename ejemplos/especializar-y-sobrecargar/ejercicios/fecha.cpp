#include <format>
#include <print>

struct Fecha {
    int dia, mes, anio;
};

template <>
struct std::formatter<Fecha> {
    bool larga = false;

    constexpr auto parse(std::format_parse_context& c) {
        auto i = c.begin();
        if (i != c.end() && *i == 'L') {
            larga = true;
            ++i;
        }
        return i;
    }
    auto format(Fecha const& f, std::format_context& c) const {
        if (larga) return std::format_to(c.out(), "{:04}-{:02}-{:02}", f.anio, f.mes, f.dia);
        return std::format_to(c.out(), "{}/{}", f.dia, f.mes);
    }
};

int main() { std::println("{0} {0:L}", Fecha{9, 4, 2026}); }
