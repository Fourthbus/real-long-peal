#!/bin/bash
# Puts the newest version of the page on the SRCF. Run it on shell.srcf.net, the first time and after each change to main:
#     ~/real-long-peal/deploy/srcf.sh
# It needs a clone in the home folder, made once with:
#     git clone --depth 1 https://github.com/Fourthbus/real-long-peal ~/real-long-peal
# GitHub Pages serves main too, but a line at the top of src/page.html sends its visitors on to the SRCF.
set -euo pipefail
main() {   # read whole before it runs, because the pull may change this file
    cd "$(dirname "${BASH_SOURCE[0]}")/.."
    local to=~/public_html/real-long-peal
    git pull --ff-only
    mkdir -p -m 755 "$to"
    if [ ! -e "$to/.htaccess" ]; then   # open to everyone, even where the rest of the site asks for a login
        printf 'AuthType None\nRequire all granted\n' > "$to/.htaccess"
        chmod 644 "$to/.htaccess"
    fi
    rsync -av --delete --chmod=D755,F644 index.html sounds ./*.png tower.svg "$to/"   # only what the page uses
    exit
}
main
