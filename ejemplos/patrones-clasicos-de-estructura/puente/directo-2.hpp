#pragma once
// region: directo
class Mapa {
public:
    Mapa();
    int hierba() const;

private:
    int casillas;
    int rios;
    double humedad[4];  // lo nuevo de la versión 2
};
// endregion
