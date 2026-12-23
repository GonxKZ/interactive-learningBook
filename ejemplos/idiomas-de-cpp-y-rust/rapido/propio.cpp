#include <cstddef>
#include <new>

#include "emisor.hpp"

// region: propio
struct Emisor::Dentro {
    double debe = 0;
    int vivas = 7;

    static void* operator new(std::size_t);
    static void operator delete(void*);
};
// endregion

// region: libres
namespace {
struct Libre {
    Libre* siguiente;
};
Libre* libres = nullptr;
constexpr std::size_t POR_TANDA = 256;
}  // namespace

void* Emisor::Dentro::operator new(std::size_t) {
    if (libres == nullptr) {
        auto* sitio = static_cast<std::byte*>(
            ::operator new(POR_TANDA * sizeof(Dentro)));
        for (std::size_t i = 0; i < POR_TANDA; ++i)
            libres = new (sitio + i * sizeof(Dentro)) Libre{libres};
    }
    Libre* este = libres;
    libres = este->siguiente;
    return este;
}

void Emisor::Dentro::operator delete(void* p) {
    libres = new (p) Libre{libres};
}
// endregion

Emisor::Emisor() : d{new Dentro} {}
Emisor::~Emisor() { delete d; }
int Emisor::vivas() const { return d->vivas; }
