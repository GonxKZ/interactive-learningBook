#include <memory>

#include "anillo.hpp"

Anillo anillo;
int dentro = 0;

// region: manejador
class Manejador {  // se le llama cuando algo que encargó ya está hecho
public:
    virtual ~Manejador() = default;
    virtual void hecho(int cuantos) = 0;
};
// endregion

// region: jugador
class Jugador final : public Manejador {
public:
    explicit Jugador(int fd) : fd_{fd} { lee(); }

    void hecho(int cuantos) override {
        if (escribiendo_) {  // la respuesta ya ha salido
            escribiendo_ = false;
            respuesta_.clear();
            return lee();
        }
        if (cuantos <= 0) return adios();
        partida_.atiende({trozo_, std::size_t(cuantos)}, respuesta_);
        escribiendo_ = !respuesta_.empty();
        if (!escribiendo_) return lee();
        anillo.encarga(IORING_OP_SEND, fd_, respuesta_.data(),
                       respuesta_.size(), this);
    }

private:
    void lee() {  // desde aquí, `trozo_` es del núcleo hasta que lo diga
        anillo.encarga(IORING_OP_RECV, fd_, trozo_, sizeof trozo_, this);
    }
    void adios() {
        close(fd_);
        delete this;
        if (--dentro == 0) cierra("proactor");
    }
    int fd_;
    bool escribiendo_ = false;
    char trozo_[TROZO];
    std::string respuesta_;
    Partida partida_;
};
// endregion

class Recepcion final : public Manejador {
public:
    explicit Recepcion(int puerta) : puerta_{puerta} { espera(); }
    void hecho(int fd) override {
        ++dentro;
        new Jugador{fd};
        espera();
    }

private:
    void espera() {
        anillo.encarga(IORING_OP_ACCEPT, puerta_, nullptr, 0, this);
    }
    int puerta_;
};

int main() {
    Recepcion recepcion{abre_la_puerta()};
    // region: gira
    for (;;)
        anillo.espera([](void* quien, int cuantos) {
            static_cast<Manejador*>(quien)->hecho(cuantos);
        });
    // endregion
}
