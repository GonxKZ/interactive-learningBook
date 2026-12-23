#include "escena.h"

struct Textura { int ancho, alto; };
struct Camara { int x, y; };
struct Informe { int cuantas; };
struct Particula { int x, v; };

Escena::Escena() : fondo(new Textura{640, 480}), particulas{{7, 3}, {20, 5}} {}
Escena::~Escena() { delete fondo; }
void Escena::mirar_desde(const Camara&) {}
Informe Escena::resumir() const { return {static_cast<int>(particulas.size())}; }
