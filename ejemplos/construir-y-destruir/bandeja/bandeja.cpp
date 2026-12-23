#include <cstddef>
#include <new>
#include <print>
#include <stdexcept>
#include <string>

// region: tipo
class Carta {
public:
    explicit Carta(std::string texto) : texto_{texto} { std::println("  nace «{}»", texto_); }
    ~Carta() { std::println("  muere «{}»", texto_); }
    const std::string& texto() const { return texto_; }

private:
    std::string texto_;
};
// endregion

// region: bandeja
class Bandeja {
public:
    Bandeja() = default;
    Bandeja(const Bandeja&) = delete;
    Bandeja& operator=(const Bandeja&) = delete;

    ~Bandeja() {
        while (cuantas_ > 0) quitar();
    }

    void poner(const std::string& texto) {
        if (cuantas_ == cabida) throw std::length_error{"la bandeja está llena"};
        cartas_[cuantas_] = new (hueco(cuantas_)) Carta{texto};
        ++cuantas_;
    }

    void quitar() {
        --cuantas_;
        cartas_[cuantas_]->~Carta();
    }

    const Carta& ultima() const { return *cartas_[cuantas_ - 1]; }

private:
    static constexpr int cabida = 3;
    void* hueco(int i) { return bytes_ + i * sizeof(Carta); }

    alignas(Carta) std::byte bytes_[cabida * sizeof(Carta)];
    Carta* cartas_[cabida];
    int cuantas_ = 0;  // las cartas de 0 a cuantas_ - 1 están vivas
};
// endregion

// region: uso
int main() {
    std::println("una bandeja vacía");
    Bandeja bandeja;
    std::println("dos cartas");
    bandeja.poner("hola");
    bandeja.poner("adiós");
    std::println("la última dice {}", bandeja.ultima().texto());
    std::println("fuera la última");
    bandeja.quitar();
    std::println("fin");
}
// endregion
