#include <cstring>
#include <print>

// region: etiqueta
class Etiqueta {
public:
    explicit Etiqueta(const char* letras) : letras_{new char[std::strlen(letras) + 1]} {
        std::strcpy(letras_, letras);
    }
    ~Etiqueta() { delete[] letras_; }

    void primera(char c) { letras_[0] = c; }
    const char* leer() const { return letras_; }

private:
    char* letras_;
};
// endregion

int main() {
    Etiqueta a{"gato"};
    Etiqueta b = a;
    b.primera('p');
    std::println("{} {}", a.leer(), b.leer());
}
