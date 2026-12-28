#include <print>
#include <string>
#include <type_traits>
#include <utility>

class Ficha {
public:
    explicit Ficha(std::string n) : nombre_(std::move(n)) {}

    template <typename Yo>
    auto&& nombre(this Yo&& yo) { return std::forward<Yo>(yo).nombre_; }

private:
    std::string nombre_;
};

int main() {
    Ficha ficha("Ana, la del segundo");
    Ficha const fija("Eva");
    static_assert(std::is_same_v<decltype(ficha.nombre()), std::string&>);
    static_assert(std::is_same_v<decltype(fija.nombre()), std::string const&>);
    static_assert(std::is_same_v<decltype(Ficha("Zoe").nombre()), std::string&&>);

    std::string copia = ficha.nombre();
    std::string mudada = std::move(ficha).nombre();
    std::println("[{}] [{}] [{}]", copia, mudada, ficha.nombre());
}
