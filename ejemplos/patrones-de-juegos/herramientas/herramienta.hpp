#pragma once
#include <string_view>

// region: base
// Lo que se cuelga del gancho de una grúa. Cada herramienta escribe `usa`, y
// para hacer algo en el juego solo tiene lo que hay debajo.
class Herramienta {
public:
    virtual ~Herramienta() = default;
    void pulsa();  // comprueba que se puede y llama a `usa`

protected:
    virtual void usa() = 0;

    void suena(std::string_view cual, float volumen);
    void echa_chispas(int cuantas);
    void empuja(float fuerza);
    bool hay_hierro() const;

private:
    int espera_ = 0;
};
// endregion
