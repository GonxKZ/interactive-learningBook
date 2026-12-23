cd /proc/sys/net/ipv4
for ajuste in tcp_congestion_control tcp_window_scaling \
    tcp_slow_start_after_idle tcp_fastopen tcp_rmem; do
    echo "$ajuste = $(cat $ajuste)"
done
