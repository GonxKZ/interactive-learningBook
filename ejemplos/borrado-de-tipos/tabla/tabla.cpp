#include <print>
#include <string>
#include <utility>

struct Operaciones {
    void (*pintar)(void const*);
    void* (*copiar)(void const*);
    void (*destruir)(void*);
};

template <typename T>
constexpr Operaciones operaciones_de{
    [](void const* p) { dibujar(*static_cast<T const*>(p)); },
    [](void const* p) -> void* { return new T(*static_cast<T const*>(p)); },
    [](void* p) { delete static_cast<T*>(p); },
};

class Dibujable {
    void* dato_;
    Operaciones const* tabla_;

public:
    template <typename T>
    Dibujable(T x) : dato_(new T(std::move(x))), tabla_(&operaciones_de<T>) {}
    Dibujable(Dibujable const& otro)
        : dato_(otro.tabla_->copiar(otro.dato_)), tabla_(otro.tabla_) {}
    Dibujable& operator=(Dibujable otro) noexcept {
        std::swap(dato_, otro.dato_);
        std::swap(tabla_, otro.tabla_);
        return *this;
    }
    ~Dibujable() { tabla_->destruir(dato_); }

    friend void dibujar(Dibujable const& d) { d.tabla_->pintar(d.dato_); }
};

struct Circulo {
    int radio;
};
void dibujar(Circulo const& c) { std::println("círculo de {}", c.radio); }
struct Letrero {
    std::string texto;
};
void dibujar(Letrero const& l) { std::println("«{}»", l.texto); }

int main() {
    Dibujable a = Circulo{3};
    Dibujable b = a;
    a = Letrero{"hola"};
    dibujar(a);
    dibujar(b);
    std::println("{} bytes", sizeof a);
}
