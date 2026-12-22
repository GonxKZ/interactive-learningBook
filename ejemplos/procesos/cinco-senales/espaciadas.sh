./cuenta &
sleep 0.2
for i in 1 2 3 4 5; do kill -USR1 $!; sleep 0.1; done
kill -TERM $!
wait
