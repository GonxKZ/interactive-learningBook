#include <memory>
#include <print>
#include <string>
#include <utility>
#include <version>

template <typename T>
class Polimorfico {
    struct Caja {
        virtual ~Caja() = default;
        virtual std::unique_ptr<Caja> copiar() const = 0;
        virtual T* objeto() = 0;
    };
    template <typename U>
    struct CajaDe final : Caja {
        explicit CajaDe(U x) : dato(std::move(x)) {}
        std::unique_ptr<Caja> copiar() const override {
            return std::make_unique<CajaDe>(dato);
        }
        T* objeto() override { return &dato; }
        U dato;
    };
    std::unique_ptr<Caja> caja_;

public:
    template <typename U>
    explicit Polimorfico(U x)
        : caja_(std::make_unique<CajaDe<U>>(std::move(x))) {}
    Polimorfico(Polimorfico const& otro) : caja_(otro.caja_->copiar()) {}
    Polimorfico(Polimorfico&&) noexcept = default;
    Polimorfico& operator=(Polimorfico otro) noexcept {
        caja_ = std::move(otro.caja_);
        return *this;
    }
    T* operator->() { return caja_->objeto(); }
    T const* operator->() const { return caja_->objeto(); }
};

struct Figura {
    virtual ~Figura() = default;
    virtual double area() const = 0;
    virtual void doblar() = 0;
};
struct Cuadrado : Figura {
    explicit Cuadrado(double l) : lado(l) {}
    double area() const override { return lado * lado; }
    void doblar() override { lado *= 2; }
    double lado;
};

struct Ficha {
    std::string nombre;
    Polimorfico<Figura> figura;
};

int main() {
    Ficha una{"patio", Polimorfico<Figura>(Cuadrado(3))};
    Ficha copia = una;
    copia.figura->doblar();
    std::println("{} {}", una.figura->area(), copia.figura->area());
#ifndef __cpp_lib_indirect
    std::println("esta biblioteca no tiene std::indirect");
#endif
#ifndef __cpp_lib_polymorphic
    std::println("ni std::polymorphic");
#endif
}
