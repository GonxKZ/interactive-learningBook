struct Nave;
struct Motor { int combustible = 40; };

int en_el_aviso(Nave* nave) {
    return static_cast<Motor*>(nave)->combustible;
}
