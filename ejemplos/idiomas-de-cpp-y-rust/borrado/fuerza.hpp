#pragma once
#include <memory>
#include <utility>

struct Vector2 {
    float x = 0, y = 0;
};

// region: fuerza
// Cualquier cosa con una función `en(Vector2)` vale como fuerza.
class Fuerza {
public:
    template <class T>
    Fuerza(T que) : dentro{std::make_unique<Modelo<T>>(std::move(que))} {}
    Fuerza(const Fuerza& otra) : dentro{otra.dentro->copia()} {}
    Fuerza(Fuerza&&) noexcept = default;
    Fuerza& operator=(Fuerza otra) noexcept {
        dentro.swap(otra.dentro);
        return *this;
    }
    ~Fuerza() = default;

    Vector2 en(Vector2 p) const { return dentro->en(p); }

private:
    struct Concepto {
        virtual ~Concepto() = default;
        virtual std::unique_ptr<Concepto> copia() const = 0;
        virtual Vector2 en(Vector2 p) const = 0;
    };
    template <class T>
    struct Modelo final : Concepto {
        explicit Modelo(T que) : que{std::move(que)} {}
        std::unique_ptr<Concepto> copia() const override {
            return std::make_unique<Modelo>(*this);
        }
        Vector2 en(Vector2 p) const override { return que.en(p); }
        T que;
    };
    std::unique_ptr<const Concepto> dentro;
};
// endregion
