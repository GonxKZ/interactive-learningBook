struct Pieza {
    virtual ~Pieza() = default;
    virtual void pintar();
    void girar();
};
using Accion = void (Pieza::*)();

Accion la_de_girar() { return &Pieza::girar; }
Accion la_de_pintar() { return &Pieza::pintar; }

void usar(Pieza& pieza, Accion accion) { (pieza.*accion)(); }
