    .globl educada, grosera
# region: educada
educada:
    pushq %rbx
    movq  $1000, %rbx
    popq  %rbx
    ret
# endregion

# region: grosera
grosera:
    movq  $1000, %rbx
    ret
# endregion
