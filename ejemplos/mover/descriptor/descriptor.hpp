#pragma once
#include <fcntl.h>
#include <unistd.h>

#include <cerrno>
#include <cstdio>
#include <system_error>
#include <utility>

// region: clase
// El número de un archivo abierto. Lo cierra quien lo tenga al final.
class Descriptor {
public:
    explicit Descriptor(const char* ruta) : numero_{open(ruta, O_RDONLY)} {
        if (numero_ == -1) throw std::system_error{errno, std::generic_category(), ruta};
    }
    ~Descriptor() { cerrar(); }

    // region: movimientos
    Descriptor(Descriptor&& otro) noexcept : numero_{std::exchange(otro.numero_, -1)} {}
    Descriptor& operator=(Descriptor&& otro) noexcept {
        if (this != &otro) {
            cerrar();
            numero_ = std::exchange(otro.numero_, -1);
        }
        return *this;
    }
    // endregion

    int numero() const { return numero_; }

private:
    int numero_;

    void cerrar() {
        if (numero_ == -1) return;
        std::printf("    se cierra el %d\n", numero_);
        close(numero_);
    }
};
// endregion
