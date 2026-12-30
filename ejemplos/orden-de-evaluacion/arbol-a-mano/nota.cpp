bool aprueba(int nota, int extra, bool repite) {
    return nota + 5 * extra > 50 && !repite;
}
