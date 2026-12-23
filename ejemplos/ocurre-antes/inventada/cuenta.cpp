int total = 0;

// region: cuenta
void cuenta(const short* lista, int cuantos) {
    for (int i = 0; i < cuantos; i++)
        if (lista[i] < 0) total++;
}
// endregion

void suma_uno() { total++; }
