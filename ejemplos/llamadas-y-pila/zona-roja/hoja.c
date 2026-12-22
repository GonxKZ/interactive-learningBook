long hoja(long a, long b) {
    volatile long pasos[2];
    pasos[0] = a + b;
    pasos[1] = a - b;
    return pasos[0] * pasos[1];
}
