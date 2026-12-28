struct lampara {
    int vatios;
    bool encendida;
};

int apaga(struct lampara *l) {
    int vatios = l->vatios;
    if (l == nullptr) return -1;
    l->encendida = false;
    return 0;
}
