#include <cstdlib>
#include <limits>
#include <print>
#include <stdexcept>

class Fraccion {
public:
    Fraccion(int num, int den) : num_{num}, den_{den} {
        if (den_ == 0) throw std::invalid_argument{"denominador 0"};
    }

    // region: repartir
    void repartir(int entre) {
        if (entre == 0) throw std::invalid_argument{"repartir entre 0"};
        long long nuevo = 1LL * den_ * entre;
        if (std::llabs(nuevo) > std::numeric_limits<int>::max()) {
            throw std::overflow_error{"el denominador no cabe"};
        }
        den_ = static_cast<int>(nuevo);
    }
    // endregion

    int denominador() const { return den_; }

private:
    int num_;
    int den_;  // nunca vale 0
};

int main() {
    Fraccion f{1, 65536};
    try {
        f.repartir(65536);
    } catch (const std::overflow_error& e) {
        std::println("{}, y sigue en {}", e.what(), f.denominador());
    }
}
