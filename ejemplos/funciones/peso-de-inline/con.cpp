inline int mezclar(int a, int b) {
    a ^= b << 3; b += a >> 2; a *= 31; b ^= a << 5; a += b >> 7;
    b *= 17; a ^= b << 1; b += a >> 4; a *= 7; b ^= a << 2;
    a += b >> 3; b *= 5; a ^= b << 6; b += a >> 1;
    return a ^ b;
}

int una(int n) { return mezclar(n, 1); }
int otra(int n) { return mezclar(2, n); }
