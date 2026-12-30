#include <cctype>
#include <compare>
#include <iostream>
#include <string>

// region: apodo
struct Apodo {
    std::string texto;

    // Mayúsculas y minúsculas valen lo mismo.
    std::weak_ordering operator<=>(const Apodo& otro) const {
        const auto minuscula = [](unsigned char letra) { return std::tolower(letra); };
        for (std::size_t i = 0; i < texto.size() && i < otro.texto.size(); ++i) {
            const auto orden = minuscula(texto[i]) <=> minuscula(otro.texto[i]);
            if (orden != 0) return orden;
        }
        return texto.size() <=> otro.texto.size();
    }
    bool operator==(const Apodo& otro) const { return (*this <=> otro) == 0; }
};
// endregion

int main() {
    // region: usar
    const Apodo a{"Ada"}, b{"ada"};
    std::cout << std::boolalpha << "a == b               " << (a == b)
              << "\nel mismo texto       " << (a.texto == b.texto) << '\n';
    // endregion
}
