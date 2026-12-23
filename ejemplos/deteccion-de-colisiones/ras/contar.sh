for f in con_y sin_saltos; do
    objdump -d --no-show-raw-insn --disassemble=$f solapar.o > $f.txt
    todas=$(grep -c '^ .*:' $f.txt)
    saltos=$(grep -cE '\sj[a-z]+ ' $f.txt)
    echo "$f: $todas instrucciones, $saltos saltos"
done
