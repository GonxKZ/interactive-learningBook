#include <cstddef>
#include <cstdio>
#include <typeinfo>

// region: clases
struct Numerado {
    int id = 7;
};

struct Nodo : virtual Numerado {
    Nodo() {
        std::ptrdiff_t lejos = reinterpret_cast<char*>(&id) - reinterpret_cast<char*>(this);
        std::printf("soy un %s y mi id está a %td bytes\n", typeid(*this).name(), lejos);
    }
    virtual ~Nodo() = default;
};

struct Observador : virtual Numerado {
    virtual ~Observador() = default;
};

struct Celda : Nodo, Observador {
    double guardado = 2;
};
// endregion

int main() {
    // region: usar
    Nodo nodo;
    Celda celda;
    // endregion
}
