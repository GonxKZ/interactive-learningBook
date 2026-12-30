#include <print>
#include <utility>
#include <vector>

int copias = 0;

struct Nota {
    double valor = 0;
    explicit Nota(double v) : valor{v} {}
    Nota(const Nota& otra) : valor{otra.valor} { ++copias; }
    Nota(Nota&&) noexcept = default;
};

class Examen {
public:
    Examen() {
        notas_.reserve(1000);
        for (int i = 0; i < 1000; ++i) notas_.emplace_back(i % 10);
    }
    const std::vector<Nota>& notas() const & { return notas_; }
    std::vector<Nota> notas() && { return std::move(notas_); }

private:
    std::vector<Nota> notas_;
};

void contar(const char* que) {
    std::println("{}: {} copias", que, std::exchange(copias, 0));
}

int main() {
    Examen examen;
    std::vector<Nota> suyas = examen.notas();
    contar("con nombre, guardando una copia");
    const std::vector<Nota>& vistas = examen.notas();
    contar("con nombre, mirando");
    std::vector<Nota> sacadas = Examen{}.notas();
    contar("de paso");
    return suyas.size() + vistas.size() == 2 * sacadas.size() ? 0 : 1;
}
