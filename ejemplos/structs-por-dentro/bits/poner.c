struct dato {
    unsigned x : 3;
    unsigned y : 5;
    unsigned z : 1;
};

void poner(struct dato *d, unsigned nuevo) { d->y = nuevo; }
