    li   a0, 5
    li   a0, 100000
    mv   a0, a1
    not  a0, a1
    beqz a0, fin
    j    fin
fin:
    ret
