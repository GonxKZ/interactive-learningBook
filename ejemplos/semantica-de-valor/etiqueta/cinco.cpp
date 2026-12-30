#include <cstring>
#include <print>
#include <type_traits>
#include <utility>

// region: cinco
class Etiqueta {
public:
    explicit Etiqueta(const char* letras) : letras_{new char[std::strlen(letras) + 1]} {
        std::strcpy(letras_, letras);
    }
    ~Etiqueta() { delete[] letras_; }

    Etiqueta(const Etiqueta& otra) : Etiqueta{otra.leer()} {}
    Etiqueta(Etiqueta&& otra) noexcept : letras_{std::exchange(otra.letras_, nullptr)} {}
    Etiqueta& operator=(Etiqueta otra) noexcept {
        std::swap(letras_, otra.letras_);
        return *this;
    }

    void primera(char c) {
        if (*leer() != '\0') letras_[0] = c;
    }
    const char* leer() const { return letras_ != nullptr ? letras_ : ""; }

private:
    char* letras_;
};
// endregion

int main() {
    Etiqueta a{"gato"};
    Etiqueta b = a;
    b.primera('p');
    std::println("{} {}", a.leer(), b.leer());
    b = b;
    a = std::move(b);
    b = a;
    std::println("{} {}", a.leer(), b.leer());

    const Etiqueta sin_letras = std::move(a);
    Etiqueta copia = a;
    copia.primera('p');
    std::println("«{}» «{}»", sin_letras.leer(), copia.leer());
    static_assert(std::is_nothrow_move_constructible_v<Etiqueta>);
}
