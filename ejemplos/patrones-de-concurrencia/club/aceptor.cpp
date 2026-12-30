#include <cstring>
#include <print>

#include "reactor.hpp"

Reactor reactor;
int por_acabar = 3;

void una_menos() {
    if (--por_acabar == 0) std::exit(0);
}

// region: aceptor
template <class Servicio>
class Aceptor final : public Manejador {  // abre, y no sabe para qué
public:
    explicit Aceptor(int puerta) : puerta_{puerta} {}
    bool listo() override {
        const int fd = accept(puerta_, nullptr, nullptr);
        reactor.apunta(fd, std::make_unique<Servicio>(fd));
        return true;
    }

private:
    int puerta_;
};
// endregion

// region: conector
template <class Servicio>
class Conector final : public Manejador {  // llama, y no espera
public:
    static void llama(std::uint16_t puerta) {
        const int fd = socket(AF_INET, SOCK_STREAM | SOCK_NONBLOCK, 0);
        const sockaddr_in d = direccion(puerta);
        connect(fd, reinterpret_cast<const sockaddr*>(&d), sizeof d);
        reactor.apunta(fd, std::make_unique<Conector>(fd, puerta), EPOLLOUT);
    }
    Conector(int fd, std::uint16_t puerta) : fd_{fd}, puerta_{puerta} {}
    bool listo() override {
        int fallo = 0;
        socklen_t mide = sizeof fallo;
        getsockopt(fd_, SOL_SOCKET, SO_ERROR, &fallo, &mide);
        std::println("{}: {}", puerta_, std::strerror(fallo));
        reactor.olvida(fd_);
        if (fallo == 0)
            reactor.apunta(fd_, std::make_unique<Servicio>(fd_));
        else
            una_menos();
        return false;  // su trabajo ha terminado
    }

private:
    int fd_;
    std::uint16_t puerta_;
};
// endregion

// region: servicios
class Servicio : public Manejador {
public:
    explicit Servicio(int fd) : fd_{fd} {}
    ~Servicio() override { close(fd_); }

protected:
    int fd_;
};

class Saluda final : public Servicio {
public:
    explicit Saluda(int fd) : Servicio{fd} { write(fd, "hola", 4); }
    bool listo() override { return false; }
};
class Ultima final : public Servicio {  // el que se ha añadido hoy
public:
    explicit Ultima(int fd) : Servicio{fd} { write(fd, "e2e4", 4); }
    bool listo() override { return false; }
};
class Oye final : public Servicio {  // el lado del que llama
public:
    using Servicio::Servicio;
    bool listo() override {
        char trozo[16];
        const ssize_t n = read(fd_, trozo, sizeof trozo);
        std::println("dice «{}»", std::string_view{trozo, std::size_t(n)});
        una_menos();
        return false;
    }
};
// endregion

// region: monta
template <class S>
void ofrece(std::uint16_t puerta) {
    const int fd = abre_la_puerta(puerta);
    reactor.apunta(fd, std::make_unique<Aceptor<S>>(fd));
}

int main() {
    ofrece<Saluda>(7465);
    ofrece<Ultima>(7466);  // todo lo que ha hecho falta
    for (const std::uint16_t puerta : {7465, 7466, 7467})
        Conector<Oye>::llama(puerta);
    std::println("tres llamadas hechas, y seguimos");
    reactor.gira();
}
// endregion
