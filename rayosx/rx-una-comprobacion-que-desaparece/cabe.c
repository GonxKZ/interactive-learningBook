int cabe(const char *libre, const char *fin, unsigned largo) {
    if (libre + largo > fin) return 1;
    if (libre + largo < libre) return 2;
    return 0;
}
