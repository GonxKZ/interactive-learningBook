struct Nave;
struct Motor { int combustible = 40; };

int en_el_aviso(Nave* nave) {
    return ((Motor*)nave)->combustible;
}
