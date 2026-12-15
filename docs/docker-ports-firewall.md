# Docker published ports and ufw

## The problem

`ports: "5432:5432"` makes the port reachable from the network even when ufw denies it. `ufw status` shows it blocked; it isn't.

## Why

ufw is a frontend that writes rules into the kernel packet filter (iptables/nftables). Its rules sit on the **INPUT** chain: packets addressed to the host itself.

Publishing a port makes Docker add its own rules:

1. `nat PREROUTING` (Docker's `DOCKER` chain): a **DNAT** rule (destination NAT) rewrites `host:5432` to the container's address, e.g. `172.18.0.3:5432`. This happens before filtering.
2. The packet is no longer addressed to the host, so the kernel routes it to the container: it traverses **FORWARD**, not INPUT.
3. Docker's FORWARD rules accept it. ufw's `deny 5432` on INPUT never sees it.

Docker doesn't integrate with ufw; both write to the same kernel tables independently.

## Standard practice

| Practice | How |
|---|---|
| Don't publish what shouldn't be reachable | Containers on the same compose network reach each other by service name (`db:5432`) without `ports:`. On the app VM, only the reverse proxy publishes ports (80/443) |
| Bind to loopback when the host needs access | `127.0.0.1:5432:5432`: the DNAT rule only matches traffic to loopback |
| Filter container traffic in `DOCKER-USER` | Docker evaluates this chain before its own rules and never overwrites it |
| Keep ufw for host services | SSH and anything not in a container |
| Firewall outside the VM | A cloud firewall (e.g. Hetzner Cloud Firewall) filters before traffic reaches the VM, so Docker's rules can't bypass it |

## Here

`docker-compose.yml` publishes Postgres and Redis ports for dev and prod-local, where the apps run on the host. The lab's prod compose files must not publish them (see [`lab-deploy-gaps.md`](lab-deploy-gaps.md)).
