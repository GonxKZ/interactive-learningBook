#include <print>
#include <string>
#include <utility>

class Ficha {
public:
    explicit Ficha(std::string nombre) : nombre_{std::move(nombre)} {}
    const std::string& nombre() const & { return nombre_; }
    std::string nombre() && { return std::move(nombre_); }

private:
    std::string nombre_;
};

Ficha leer() { return Ficha{"Margarita Salas Falgueras"}; }

int main() {
    const std::string& nombre = leer().nombre();
    std::println("{}", nombre);
}
