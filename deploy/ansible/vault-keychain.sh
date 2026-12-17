#!/bin/sh
# Store the password once with:
#   security add-generic-password -a "$USER" -s decentdebates-ansible-vault -w
exec security find-generic-password -a "$USER" -s decentdebates-ansible-vault -w
