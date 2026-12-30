// Lo único que sabe cuándo se ordena y con qué método.
#pragma once
#include <vector>
#include "giros.hpp"

// region: orden
class Orden {
public:
    explicit Orden(const Giros& de);
    int en(int sitio);  // qué giro va en ese sitio de la lista

private:
    std::vector<int> cual;
};
// endregion
