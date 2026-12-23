#include <cstdio>
#include <stdexcept>

// region: a-mano
struct Nodo {
    enum class Clase { numero, celda };
    const Clase clase;
    virtual double valor() const = 0;
    virtual ~Nodo() = default;

protected:
    explicit Nodo(Clase clase) : clase(clase) {}
};

struct Numero : Nodo {
    static constexpr Clase la_suya = Clase::numero;
    Numero() : Nodo(la_suya) {}
    double valor() const override { return 1; }
};

struct Celda : Nodo {
    static constexpr Clase la_suya = Clase::celda;
    double guardado = 2;
    Celda() : Nodo(la_suya) {}
    double valor() const override { return guardado; }
};

template <class T>
const T* como(const Nodo& nodo) {
    return nodo.clase == T::la_suya ? static_cast<const T*>(&nodo) : nullptr;
}
// endregion

int main() {
    // region: usar
    Celda celda;
    Numero uno;
    std::printf("%s, %s\n", como<Celda>(celda) ? "una celda" : "otra cosa", como<Celda>(uno) ? "una celda" : "otra cosa");
    try {
        throw std::runtime_error("lanzar y atrapar sigue funcionando");
    } catch (const std::exception& error) {
        std::puts(error.what());
    }
    // endregion
}
