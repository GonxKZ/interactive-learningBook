struct ajustes {
#if VERSION == 2
    int version;
#endif
    float gravedad;
    float rebote;
};

[[gnu::noipa]]
float caida(const struct ajustes *a, float segundos) {
    return a->gravedad * segundos * segundos / 2;
}

float en_la_tierra() {
    struct ajustes tierra = {.gravedad = 9.8f, .rebote = 0.9f};
    return caida(&tierra, 2);
}
