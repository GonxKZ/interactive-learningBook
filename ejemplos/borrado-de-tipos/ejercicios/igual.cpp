#include <memory>
#include <print>
#include <string>
#include <utility>

class Valor {
    struct Concepto {
        virtual ~Concepto() = default;
        virtual bool igual(Concepto const& otro) const = 0;
    };
    template <typename T>
    struct Modelo final : Concepto {
        explicit Modelo(T x) : dato(std::move(x)) {}
        bool igual(Concepto const& otro) const override {
            auto m = dynamic_cast<Modelo const*>(&otro);
            return m != nullptr && m->dato == dato;
        }
        T dato;
    };
    std::unique_ptr<Concepto> dentro_;

public:
    template <typename T>
    Valor(T x) : dentro_(std::make_unique<Modelo<T>>(std::move(x))) {}

    friend bool operator==(Valor const& a, Valor const& b) {
        return a.dentro_->igual(*b.dentro_);
    }
};

int main() {
    Valor siete = 7, otro = 7, letras = std::string("7"), largo = 7L;
    std::println("{} {} {}", siete == otro, siete == letras, siete == largo);
}
