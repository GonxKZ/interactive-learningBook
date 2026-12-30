#pragma once

// region: guarda
template <class Accion>
class Guarda {
public:
    explicit Guarda(Accion accion) : accion_{accion} {}
    ~Guarda() {
        if (activa_) accion_();
    }
    void desactivar() { activa_ = false; }

    Guarda(const Guarda&) = delete;
    Guarda& operator=(const Guarda&) = delete;

private:
    Accion accion_;
    bool activa_ = true;
};
// endregion
