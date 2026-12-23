#include <optional>
#include <print>
#include <utility>
#include <vector>

class Notas {
    std::vector<int> notas_;
    mutable std::optional<int> suma_;

public:
    explicit Notas(std::vector<int> notas) : notas_{std::move(notas)} {}

    void poner(int nota) {
        notas_.push_back(nota);
        suma_.reset();
    }

    int suma() const {
        if (!suma_) {
            std::println("sumando");
            int total = 0;
            for (int nota : notas_) total += nota;
            suma_ = total;
        }
        return *suma_;
    }
};

int main() {
    Notas notas{{4, 6, 8}};
    std::println("{}", notas.suma());
    std::println("{}", notas.suma());
    notas.poner(2);
    std::println("{}", notas.suma());
}
