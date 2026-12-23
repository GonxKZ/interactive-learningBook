#include <print>
#include <string>
#include <type_traits>

// region: cero
class Etiqueta {
public:
    explicit Etiqueta(std::string letras) : letras_{std::move(letras)} {}

    void primera(char c) {
        if (!letras_.empty()) letras_[0] = c;
    }
    const std::string& leer() const { return letras_; }

private:
    std::string letras_;
};
// endregion

int main() {
    Etiqueta a{"gato"};
    Etiqueta b = a;
    b.primera('p');
    std::println("{} {}", a.leer(), b.leer());

    Etiqueta vacia{""};
    vacia.primera('p');
    std::println("«{}»", vacia.leer());
    static_assert(std::is_nothrow_move_constructible_v<Etiqueta>);
}
