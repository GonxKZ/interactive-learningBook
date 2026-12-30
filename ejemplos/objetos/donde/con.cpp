#include "tiene.hpp"

struct billete { int euros; };

bool prueba(const std::vector<billete> &caja) { return esta(caja, billete{20}); }
