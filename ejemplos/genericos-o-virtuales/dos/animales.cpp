#include <print>
#include <string_view>

namespace con_virtual {
struct Animal {
    virtual ~Animal() = default;
    virtual std::string_view ruido() const = 0;
};
struct Perro : Animal {
    int edad = 3;
    std::string_view ruido() const override { return "guau"; }
};
struct Gato : Animal {
    int edad = 5;
    std::string_view ruido() const override { return "miau"; }
};
void saludar(Animal const& a) { std::println("{}", a.ruido()); }
}

namespace con_plantilla {
struct Perro {
    int edad = 3;
    std::string_view ruido() const { return "guau"; }
};
struct Gato {
    int edad = 5;
    std::string_view ruido() const { return "miau"; }
};
template <typename A>
void saludar(A const& a) { std::println("{}", a.ruido()); }
}

int main() {
    con_virtual::saludar(con_virtual::Perro{});
    con_virtual::saludar(con_virtual::Gato{});
    con_plantilla::saludar(con_plantilla::Perro{});
    con_plantilla::saludar(con_plantilla::Gato{});
    std::println("{} y {} bytes", sizeof(con_virtual::Perro),
                 sizeof(con_plantilla::Perro));
}
