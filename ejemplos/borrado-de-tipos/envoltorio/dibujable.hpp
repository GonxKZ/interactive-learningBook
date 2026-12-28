#pragma once
#include <memory>
#include <utility>

class Dibujable {
    struct Concepto {
        virtual ~Concepto() = default;
        virtual std::unique_ptr<Concepto> copiar() const = 0;
        virtual void pintar(int margen) const = 0;
    };
    template <typename T>
    struct Modelo final : Concepto {
        explicit Modelo(T x) : dato(std::move(x)) {}
        std::unique_ptr<Concepto> copiar() const override {
            return std::make_unique<Modelo>(dato);
        }
        void pintar(int margen) const override { dibujar(dato, margen); }
        T dato;
    };
    std::unique_ptr<Concepto> dentro_;

public:
    template <typename T>
    Dibujable(T x) : dentro_(std::make_unique<Modelo<T>>(std::move(x))) {}

    Dibujable(Dibujable const& otro) : dentro_(otro.dentro_->copiar()) {}
    Dibujable(Dibujable&&) noexcept = default;
    Dibujable& operator=(Dibujable otro) noexcept {
        dentro_ = std::move(otro.dentro_);
        return *this;
    }

    friend void dibujar(Dibujable const& d, int margen) {
        d.dentro_->pintar(margen);
    }
};
