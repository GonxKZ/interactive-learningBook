enum class Estado { quieto, agachado, andando, corriendo, saltando };

const char* nombre(Estado valor) {
    if (valor == Estado::quieto) return "quieto";
    if (valor == Estado::agachado) return "agachado";
    if (valor == Estado::andando) return "andando";
    if (valor == Estado::corriendo) return "corriendo";
    if (valor == Estado::saltando) return "saltando";
    return "?";
}
