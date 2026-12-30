struct Aviso {
    ~Aviso();
};

// region: llamadas
int puede();
int promete() noexcept;

int llamar_a_la_que_puede() {
    Aviso aviso;
    return puede();
}

int llamar_a_la_que_promete() {
    Aviso aviso;
    return promete();
}
// endregion
