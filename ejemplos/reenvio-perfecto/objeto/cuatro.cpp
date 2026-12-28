#include <print>
#include <string>
#include <utility>

class Ficha {
public:
    explicit Ficha(std::string n) : nombre_(std::move(n)) {}

    std::string& nombre() & { return nombre_; }
    std::string const& nombre() const& { return nombre_; }
    std::string&& nombre() && { return std::move(nombre_); }

private:
    std::string nombre_;
};

int main() {
    Ficha ficha("Ana, la del segundo");
    std::string copia = ficha.nombre();
    std::string mudada = std::move(ficha).nombre();
    std::println("[{}] [{}] [{}]", copia, mudada, ficha.nombre());
}
