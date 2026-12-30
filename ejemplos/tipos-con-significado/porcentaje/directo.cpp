#include <optional>

class Porcentaje {
public:
    static std::optional<Porcentaje> crear(int valor) {
        if (valor < 0 || valor > 100) return std::nullopt;
        return Porcentaje{valor};
    }
    int valor() const { return valor_; }

private:
    explicit Porcentaje(int valor) : valor_{valor} {}
    int valor_;
};

int main() {
    Porcentaje p{130};
}
