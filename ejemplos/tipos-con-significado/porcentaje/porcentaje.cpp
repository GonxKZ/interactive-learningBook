#include <optional>
#include <print>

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
    for (int candidato : {-1, 0, 100, 101}) {
        if (auto p = Porcentaje::crear(candidato))
            std::println("{:4}  vale {}", candidato, p->valor());
        else
            std::println("{:4}  no es un porcentaje", candidato);
    }
}
