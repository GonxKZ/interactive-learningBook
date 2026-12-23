#include <cstdio>

struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Observador {
    virtual void avisar() = 0;
    virtual ~Observador() = default;
};

// region: celda
class Celda : public Nodo {
public:
    double valor() const override { return guardado_; }
    Observador& oreja() { return oreja_; }
    bool al_dia() const { return al_dia_; }

private:
    struct Oreja : Observador {
        Celda& celda;
        explicit Oreja(Celda& celda) : celda(celda) {}
        void avisar() override { celda.al_dia_ = false; }
    };
    double guardado_ = 2;
    bool al_dia_ = true;
    Oreja oreja_{*this};
};
// endregion

int main() {
    // region: usar
    Celda celda;
    Observador& observador = celda.oreja();
    observador.avisar();
    std::printf("¿al día? %s\n", celda.al_dia() ? "sí" : "no");
    std::printf("mide %zu\n", sizeof(Celda));
    // endregion
}
