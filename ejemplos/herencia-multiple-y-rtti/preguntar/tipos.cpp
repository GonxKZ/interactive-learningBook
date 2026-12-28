#include <cstdio>
#include <cstdlib>
#include <cxxabi.h>
#include <memory>
#include <string>
#include <typeinfo>

struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Observador {
    virtual void avisar() = 0;
    virtual ~Observador() = default;
};

struct Celda : Nodo, Observador {
    double guardado = 2;
    double valor() const override { return guardado; }
    void avisar() override {}
};

// region: legible
std::string legible(const std::type_info& tipo) {
    int estado = 0;
    std::unique_ptr<char, decltype(&std::free)> nombre(
        abi::__cxa_demangle(tipo.name(), nullptr, nullptr, &estado), &std::free);
    return estado == 0 ? nombre.get() : tipo.name();
}
// endregion

int main() {
    // region: preguntar
    Celda celda;
    const Nodo* nodo = &celda;
    std::printf("%s %s %s\n", typeid(nodo).name(), typeid(*nodo).name(), typeid(3.5).name());
    std::printf("%s, %s\n", legible(typeid(nodo)).c_str(), legible(typeid(*nodo)).c_str());
    std::printf("¿es una Celda? %s\n", typeid(*nodo) == typeid(Celda) ? "sí" : "no");
    std::printf("¿es un Nodo? %s\n", typeid(*nodo) == typeid(Nodo) ? "sí" : "no");

    nodo = nullptr;
    try {
        std::puts(typeid(*nodo).name());
    } catch (const std::bad_typeid& error) {
        std::printf("con un puntero nulo, %s\n", error.what());
    }
    // endregion
}
