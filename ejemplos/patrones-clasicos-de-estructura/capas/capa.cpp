#include "virtuales.hpp"

std::unique_ptr<Salida> crea() { return std::make_unique<ConClave>(nullptr); }
