#include <cstddef>
#include <memory>
#include <print>
#include <string>
#include <utility>
#include <vector>

class Contador {
    struct Dentro {
        virtual ~Dentro() = default;
        virtual void avanzar() = 0;
        virtual std::size_t leer() const = 0;
    };
    template <class T>
    struct Caja final : Dentro {
        T estado;
        explicit Caja(T e) : estado{std::move(e)} {}
        void avanzar() override { estado.avanzar(); }
        std::size_t leer() const override { return estado.leer(); }
    };
    std::unique_ptr<Dentro> dentro;

public:
    template <class T>
    explicit Contador(T e) : dentro{std::make_unique<Caja<T>>(std::move(e))} {}
    void avanzar() { dentro->avanzar(); }
    std::size_t leer() const { return dentro->leer(); }
};

struct Cifra {
    std::size_t n = 0;
    void avanzar() { ++n; }
    std::size_t leer() const { return n; }
};
struct Palotes {
    std::string rayas;
    void avanzar() { rayas += '|'; }
    std::size_t leer() const { return rayas.size(); }
};

int main() {
    std::vector<Contador> contadores;
    contadores.emplace_back(Cifra{});
    contadores.emplace_back(Palotes{});
    for (Contador& c : contadores) {
        for (int i = 0; i < 3; ++i) c.avanzar();
        std::println("{}", c.leer());
    }
}
