struct Sala {
    explicit Sala(int) {}
    Sala(Sala const&) = delete;
};

Sala abrir() { return Sala{4}; }

Sala principal = abrir();
