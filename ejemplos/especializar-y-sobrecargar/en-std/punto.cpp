#include <format>
#include <functional>
#include <print>
#include <type_traits>
#include <unordered_set>

struct Punto {
    int x, y;
    bool operator==(Punto const&) const = default;
};

template <>
struct std::hash<Punto> {
    std::size_t operator()(Punto const& p) const noexcept {
        return std::hash<int>{}(p.x) * 31 + std::hash<int>{}(p.y);
    }
};

template <>
struct std::formatter<Punto> {
    constexpr auto parse(std::format_parse_context& c) { return c.begin(); }
    auto format(Punto const& p, std::format_context& c) const {
        return std::format_to(c.out(), "({}, {})", p.x, p.y);
    }
};

#ifdef MAL
template <>
struct std::is_integral<Punto> : std::true_type {};
#endif

int main() {
    std::unordered_set<Punto> vistos{{5, 6}, {7, 9}, {5, 6}};
    std::println("{} {}", vistos.size(), Punto{5, 6});
#ifdef MAL
    std::println("¿entero? {}  ¿clase? {}", std::is_integral_v<Punto>, std::is_class_v<Punto>);
#endif
}
