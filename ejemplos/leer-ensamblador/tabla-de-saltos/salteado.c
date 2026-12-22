long salteado(int orden, long a, long b) {
    switch (orden) {
    case 1: return a + b;
    case 40: return a - b;
    case 900: return a * b;
    case 5000: return a & b;
    case 70000: return a | b;
    default: return 0;
    }
}
