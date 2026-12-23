#include "reactor.hpp"

int dentro = 0;

// region: manejadores
class Jugador final : public Manejador {
public:
    explicit Jugador(int fd) : fd_{fd} { ++dentro; }
    ~Jugador() override {
        close(fd_);
        if (--dentro == 0) cierra("reactor");
    }
    bool listo() override {
        char trozo[TROZO];
        const ssize_t n = read(fd_, trozo, sizeof trozo);
        if (n <= 0) return false;
        std::string respuesta;
        partida_.atiende({trozo, std::size_t(n)}, respuesta);
        if (!respuesta.empty())
            write(fd_, respuesta.data(), respuesta.size());
        return true;
    }

private:
    int fd_;
    Partida partida_;
};

class Recepcion final : public Manejador {
public:
    Recepcion(Reactor& reactor, int puerta)
        : reactor_{reactor}, puerta_{puerta} {}
    bool listo() override {
        const int fd = accept(puerta_, nullptr, nullptr);
        reactor_.apunta(fd, std::make_unique<Jugador>(fd));
        return true;
    }

private:
    Reactor& reactor_;
    int puerta_;
};
// endregion

int main() {
    Reactor reactor;
    const int puerta = abre_la_puerta();
    reactor.apunta(puerta, std::make_unique<Recepcion>(reactor, puerta));
    reactor.gira();
}
