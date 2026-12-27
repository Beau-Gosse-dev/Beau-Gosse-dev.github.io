#!/bin/zsh
cd "${0:A:h}"
exec /usr/bin/caffeinate -i /usr/bin/python3 -B -u app/server.py --open
