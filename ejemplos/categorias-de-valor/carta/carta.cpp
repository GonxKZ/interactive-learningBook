#include <iostream>
#include <string>
#include <utility>

#ifndef DOS
// region: una
class Carta {
public:
    explicit Carta(std::string t) : texto_(std::move(t)) {}
    const std::string& texto() const { return texto_; }

private:
    std::string texto_;
};
// endregion
#else
// region: dos
class Carta {
public:
    explicit Carta(std::string t) : texto_(std::move(t)) {}
    const std::string& texto() const& { return texto_; }
    std::string texto() && { return std::move(texto_); }

private:
    std::string texto_;
};
// endregion
#endif

// region: usar
Carta escribir() { return Carta{"Querida Ada, te escribo desde un puerto del norte."}; }

int main() {
    const std::string& t = escribir().texto();
    std::cout << t << '\n';
}
// endregion
