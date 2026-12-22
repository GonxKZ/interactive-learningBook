long con_while(const char *s) {
    long n = 0;
    while (s[n] != 0) n += 1;
    return n;
}

long con_for(const char *s) {
    long n;
    for (n = 0; s[n] != 0; n += 1) {}
    return n;
}

long con_goto(const char *s) {
    long n = 0;
    if (s[0] == 0) goto fin;
otra:
    n += 1;
    if (s[n] != 0) goto otra;
fin:
    return n;
}
