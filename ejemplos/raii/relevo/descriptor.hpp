#pragma once
#include <cerrno>
#include <fcntl.h>
#include <system_error>
#include <unistd.h>

// region: clase
class Descriptor {
public:
    explicit Descriptor(const char* ruta, int modo = O_RDONLY)
        : numero_{open(ruta, modo, 0644)} {
        if (numero_ == -1)
            throw std::system_error{errno, std::generic_category(), ruta};
    }
    ~Descriptor() { close(numero_); }

    Descriptor(const Descriptor&) = delete;
    Descriptor& operator=(const Descriptor&) = delete;

    int numero() const { return numero_; }

private:
    int numero_;
};
// endregion
