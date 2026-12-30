#pragma once

// region: registro
class Registro {
public:
    explicit Registro(int primero);
    int apunta() { return siguiente++; }

private:
    int siguiente;
};
// endregion
#ifdef CON_FUNCION
// region: funcion
Registro& el_registro();
// endregion
#else
extern Registro el_registro_global;
inline Registro& el_registro() { return el_registro_global; }
#endif
