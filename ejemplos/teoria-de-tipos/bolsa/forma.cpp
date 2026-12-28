#include <concepts>
#include <print>
#include <string>

struct Animal {
    virtual ~Animal() = default;
    virtual std::string voz() const = 0;
};
struct Robot {
    std::string voz() const { return "bip"; }
};

template <class T>
concept ConVoz = requires(T const& t) {
    { t.voz() } -> std::convertible_to<std::string>;
};

void oir_por_forma(ConVoz auto const& x) {
    std::println("{}", x.voz());
}
void oir_por_nombre(Animal const& x) {
    std::println("{}", x.voz());
}

int main() {
    oir_por_forma(Robot{});
#ifdef POR_NOMBRE
    oir_por_nombre(Robot{});
#endif
}
