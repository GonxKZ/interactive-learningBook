#include "nave.hpp"

int en_el_panel(Nave* nave) {
    return ((Motor*)nave)->combustible;
}
