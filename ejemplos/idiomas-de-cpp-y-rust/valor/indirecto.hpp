#pragma once
#include <memory>
#include <utility>

// region: indirecto
// Un T en el montón que se copia como si estuviera aquí.
template <class T>
class Indirecto {
public:
    Indirecto() : p{new T{}} {}
    template <class... Datos>
    explicit Indirecto(std::in_place_t, Datos&&... datos)
        : p{new T{std::forward<Datos>(datos)...}} {}
    Indirecto(const Indirecto& otro) : p{new T(*otro)} {}
    Indirecto(Indirecto&&) noexcept = default;
    Indirecto& operator=(Indirecto otro) noexcept {
        p.swap(otro.p);
        return *this;
    }
    ~Indirecto() = default;

    T& operator*() { return *p; }
    const T& operator*() const { return *p; }
    T* operator->() { return p.get(); }
    const T* operator->() const { return p.get(); }

private:
    std::unique_ptr<T> p;
};
// endregion
