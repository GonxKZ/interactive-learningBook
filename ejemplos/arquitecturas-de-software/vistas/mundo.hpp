#pragma once
#include <vector>
#include "fuerzas.hpp"

struct Mundo {
    std::vector<Vec> p;
    void paso();
};
