#include <algorithm>
#include <utility>

#include "bloques.hpp"

// region: cinco
class Estela {
public:
    explicit Estela(std::size_t n) : n_{n}, y_{bloques.pedir(n)} {}

    ~Estela() { bloques.soltar(y_); }

    Estela(const Estela& otra) : n_{otra.n_}, y_{bloques.pedir(n_)} {
        std::copy_n(otra.y_, n_, y_);
    }
    Estela& operator=(const Estela& otra) {
        Estela copia{otra};
        intercambiar(copia);
        return *this;
    }

    Estela(Estela&& otra) noexcept
        : n_{std::exchange(otra.n_, 0)}, y_{std::exchange(otra.y_, nullptr)} {}
    Estela& operator=(Estela&& otra) noexcept {
        Estela ya_mia{std::move(otra)};
        intercambiar(ya_mia);
        return *this;
    }
    // endregion

    int bloque() const { return bloques.cual(y_); }

private:
    void intercambiar(Estela& otra) noexcept {
        std::swap(n_, otra.n_);
        std::swap(y_, otra.y_);
    }

    std::size_t n_;
    double* y_;
};

int main() {
    // region: usar
    Estela a{3};
    std::println("Estela b = a;");
    Estela b = a;
    std::println("b = a;");
    b = a;
    std::println("a = a;");
    a = a;
    std::println("Estela c = std::move(a);");
    Estela c = std::move(a);
    std::println("b = std::move(c);");
    b = std::move(c);
    std::println("a tiene el bloque {}, b el {} y c el {}", a.bloque(), b.bloque(), c.bloque());
    std::println("se acaba el programa");
    // endregion
}
