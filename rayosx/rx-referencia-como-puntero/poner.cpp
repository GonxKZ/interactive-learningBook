void poner_por_referencia(int& nota) { nota = 7; }

void poner_por_puntero(int* nota) { *nota = 7; }

int local(int nota) {
    int& otra = nota;
    otra += 1;
    return nota;
}
