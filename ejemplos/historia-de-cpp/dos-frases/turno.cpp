struct Turno {
    int numero = 0;
    Turno& operator++() {
        ++numero;
        return *this;
    }
    Turno operator++(int) = default;
};
