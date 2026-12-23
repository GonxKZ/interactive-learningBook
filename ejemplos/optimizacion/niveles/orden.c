int golpe(int fuerza, int regalo) {
    int nivel = 1;
    int extra = 0;
    if (nivel > 5) extra = regalo;
    return fuerza / 2 + extra;
}
