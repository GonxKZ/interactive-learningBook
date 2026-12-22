// Lo que se empujan las partículas entre ellas. Es la misma cuenta para todos los programas, así que está
// aquí, fuera de lo que se compara: lee las posiciones que da cada uno y escribe la fuerza de cada una.
#pragma once

#include <cstdint>
#include <vector>
#include "arquitecturas.h"

class Vecinas {
public:
    explicit Vecinas(int cuantas);
    void empujar(partida *por_id);

private:
    int n_;  // celdas por lado
    // Las partículas en el orden en que las guarda el modelo. Cada reparto parte del que dejó el anterior,
    // y de ese orden depende cómo se redondean las sumas.
    std::vector<std::uint32_t> orden_, otro_;
    std::vector<int> celda_, inicio_, libre_;
};
