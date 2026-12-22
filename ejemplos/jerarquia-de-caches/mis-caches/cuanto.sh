# Lo que sabe Linux de las cachés, y a qué frecuencia va ahora un núcleo.
lscpu -C=NAME,ONE-SIZE,ALL-SIZE,WAYS,TYPE,SETS,COHERENCY-SIZE
echo "un núcleo va a $(($(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_cur_freq) / 1000)) MHz"
