# Deploy Parlino on a small server

This guide puts Parlino on the internet at your own address, for example `https://parlino.example.com`, with HTTPS, accounts, reports and daily reminders. You need no previous server experience. Expect about an hour the first time.

```
Browser ──HTTPS──▶ Caddy (ports 80 and 443, certificates) ──▶ Parlino app (port 4317, private) ──▶ SQLite volume
```

Two containers run on the server. **Caddy** gets and renews the HTTPS certificate automatically and forwards requests. **app** is Parlino itself; only Caddy can reach it. Everything the app stores lives in one Docker volume, which you back up.

## What you need

- **A virtual server (VPS)** with Ubuntu 24.04 or Debian 12, 1 CPU, at least 1 GB of memory (2 GB is more comfortable) and 10 GB of disk. Intel/AMD and ARM both work. Any provider is fine; you get an **IP address** and a way to log in with **SSH**.
- **A domain name** you control, for example `example.com`, so you can create `parlino.example.com`.
- **An email address** that push services can use to contact you about reminders.

In the commands below, replace `parlino.example.com`, `203.0.113.10` (your server's IP address) and `you@example.com` with your own values. Commands starting with `sudo` run as administrator; if you are logged in as `root`, you can leave out `sudo`.

## 1. Point your domain at the server

In your domain provider's DNS settings, create a record:

| Type | Name | Value |
| --- | --- | --- |
| `A` | `parlino` | your server's IPv4 address, e.g. `203.0.113.10` |

If your server also has an IPv6 address, add an `AAAA` record with it; the setup below keeps IPv6 visitors apart (it needs Docker 27 or newer, which step 3 installs). Do not add an `AAAA` record otherwise: a wrong one prevents the certificate. If your DNS provider is also a CDN, such as Cloudflare, set the record to **DNS only**: when the CDN proxies the traffic, Parlino sees the CDN's addresses instead of your visitors' and all of them share one rate limit (see [Behind a CDN](#behind-a-cdn) if you need the proxy).

Changes can take from a few minutes to a few hours. Check from your computer:

```sh
nslookup parlino.example.com
```

Continue when it shows your server's IP address.

## 2. Log in with a key instead of a password

Passwords for SSH get guessed by bots all day. A key cannot be guessed. On **your computer**, in a terminal (Windows: PowerShell), create a key if you do not have one yet; press Enter to accept the file name and choose a passphrase:

```sh
ssh-keygen -t ed25519
```

Copy it to the server; this asks for the server's password one last time:

```sh
ssh-copy-id root@203.0.113.10
```

On Windows, which has no `ssh-copy-id`, use instead:

```powershell
type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh root@203.0.113.10 "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"
```

Now log in. It must work **without** the server's password (your key's passphrase is fine):

```sh
ssh root@203.0.113.10
```

Only then switch off password logins on the server:

```sh
printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin prohibit-password\n' | sudo tee /etc/ssh/sshd_config.d/01-keys-only.conf
sudo sshd -t && sudo systemctl reload ssh
```

Keep this session open and test a new login from a **second** terminal. If it fails, delete the file with `sudo rm /etc/ssh/sshd_config.d/01-keys-only.conf`, run `sudo systemctl reload ssh` in the open session and check the key steps again.

## 3. Prepare the server

Install updates and Docker. The second command uses Docker's official install script; the [Docker documentation](https://docs.docker.com/engine/install/) describes the same steps by hand.

```sh
sudo apt update && sudo apt upgrade -y
curl -fsSL https://get.docker.com | sudo sh
sudo docker run --rm hello-world
sudo docker version --format '{{.Server.Version}}'
```

The third command prints *Hello from Docker!*; the last one must show version 27 or newer. Install automatic security updates too:

```sh
sudo apt install -y unattended-upgrades
```

**Open the web ports.** If your provider has a firewall in its web console, allow incoming TCP 22, 80 and 443 and UDP 443. If you use `ufw` on the server:

```sh
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw enable
```

Ports that Docker publishes are reachable **even when ufw blocks them**, because Docker writes its own firewall rules. That is why only Caddy publishes ports here: never add a `ports:` section to the `app` service in `compose.yaml`.

**Add swap on a 1 GB server.** Building the app needs about 1 GB of memory. Without swap the build can stop with `Killed`:

```sh
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

Check the free disk space with `df -h /`. Keep at least 3 GB free for Docker images, the database and backups.

## 4. Download Parlino

Use a **release** rather than the newest development state. Releases are tested and listed on the repository's Releases page as tags such as `v0.2.0`:

```sh
sudo apt install -y git
git clone https://github.com/valentinorusconi/parlino.git parlino
cd parlino
git tag --sort=-v:refname | head -5
git checkout v0.2.0
cd deploy
```

If you run your own fork, use its address instead. Check out the newest tag from the list. **Run every `docker compose` command in this guide inside the `parlino/deploy` folder.**

## 5. Configure

Create the settings file `.env` in `parlino/deploy`, readable only by you:

```sh
cat > .env <<'EOF'
DOMAIN=parlino.example.com
VAPID_SUBJECT=mailto:you@example.com
TZ=Europe/Berlin
EOF
chmod 600 .env
nano .env
```

Change the values in the editor, then save with Ctrl+O, Enter and quit with Ctrl+X.

- `DOMAIN`: the address from step 1, without `https://` and without a slash.
- `VAPID_SUBJECT`: how push services can reach you, `mailto:` plus your email address, or the `https://` address of your site. Apple's push service rejects reminders without a valid contact.
- `TZ`: the time zone of most learners, as an [IANA name](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones) such as `Europe/Rome`. Weekly rankings run from Monday to Sunday in this zone. Each learner's reminders use their own device's time zone.

Optional lines:

- `REGISTRATION=closed` stops new registrations, for example once your group has its accounts. Existing accounts keep working.
- `MAX_USERS=1000` is the number of accounts the server accepts (1000 by default). Each account can store up to 512 KiB.

## 6. Start

```sh
sudo docker compose up -d --build
```

The first build downloads and compiles everything and takes a few minutes. Then check the status:

```sh
sudo docker compose ps
```

`app` should show `healthy` and `caddy` `running`. Open `https://parlino.example.com` in your browser. The first certificate can take a minute; until then the browser may show a security warning. Create an account to try the whole setup.

### Before you invite people

Anyone who knows the address can create an account while registration is open, and every account sees the names, avatars and scores of all others: treat them as public. Tell your learners, publish a privacy notice (in the EU it is required: who runs the server, what is stored, why and for how long, see [what is stored](#what-is-stored-and-for-how-long)), and close registration with `REGISTRATION=closed` if the server is only for a known group.

## Everyday tasks

### Look at the logs

```sh
sudo docker compose logs -f app      # the app; Ctrl+C stops following
sudo docker compose logs caddy       # certificates and web server
```

The app logs one line per reminder round that sent something, such as `Parlino reminders: 12 sent, 1 removed, 0 failed`, and every unexpected error. Docker rotates the logs, so they never fill the disk.

### Check the disk space

```sh
df -h /
sudo docker system df
```

If the disk fills up, delete old backups and unused images (`sudo docker image prune -f`). A sudden jump in used space can mean spam registrations; see [manage accounts](#manage-accounts).

### Update to a new release

Make a backup first (see below). Then switch to the new release (replace `v0.3.0` with the newest tag), fetch the newest base images and rebuild:

```sh
cd ~/parlino && git fetch --tags && git checkout v0.3.0
cd deploy
sudo docker compose pull caddy
sudo docker compose build --pull
sudo docker compose up -d
sudo docker image prune -f
```

If you follow the development branch instead of releases, use `git pull` in place of `git fetch --tags && git checkout ...`. Run the update every few weeks even without a new release: `build --pull` and `pull caddy` bring the security fixes of Node.js, Debian and Caddy. Your data stays in the volume. The last command deletes old image versions. Installed apps pick up the new version the next time learners open them.

### Back up the data

One command writes a consistent copy of the database, also while Parlino is running. `umask 077` makes the file readable only by you:

```sh
umask 077
sudo docker compose exec -T app node server/backup.mjs - > parlino-$(date +%F).sqlite
```

The file, e.g. `parlino-2026-12-17.sqlite`, contains accounts with their password hashes, learning progress, reports, reminder subscriptions and the reminder key. Keep it private. Copy it to your computer, from a terminal **on your computer**:

```sh
scp root@203.0.113.10:parlino/deploy/parlino-2026-12-17.sqlite .
```

**Daily automatic backups**, kept for 14 days: create the folder and open the administrator's schedule:

```sh
sudo mkdir -m 700 -p /root/backups
sudo crontab -e
```

Add this line at the end, adjusting `/root/parlino` if you downloaded Parlino somewhere else. In crontab, `%` must be written as `\%`.

```
15 3 * * * umask 077 && cd /root/parlino/deploy && docker compose exec -T app node server/backup.mjs - > /root/backups/parlino-$(date +\%F).sqlite && find /root/backups -name 'parlino-*.sqlite' -mtime +14 -delete
```

A backup on the same server does not survive the loss of the server. Copy backups elsewhere from time to time, or use your provider's snapshot feature as well.

### Restore a backup

This **replaces all current data** with the backup:

```sh
sudo docker compose stop app
sudo docker compose run --rm --no-deps -T app node server/restore.mjs - < parlino-2026-12-17.sqlite
sudo docker compose start app
```

The restore first checks that the backup is complete and undamaged and stops with an error otherwise. It keeps the data it replaced as `parlino.sqlite.before-restore` in the volume; to go back to it, stop the app again and run `sudo docker compose run --rm --no-deps -T app node server/restore.mjs data/parlino.sqlite.before-restore`.

### Manage accounts

```sh
sudo docker compose exec app node server/accounts.mjs
sudo docker compose exec app node server/accounts.mjs --delete Spammer_1 --delete Spammer_2
```

The list shows when each account was created and last used, how much it stores and its reports. Deleting an account also deletes its sessions, follows, cheers, reminders and reports. After a wave of spam accounts, also set `REGISTRATION=closed` in `.env` and run `sudo docker compose up -d`.

### Read content reports

Learners can report exercises from the app. To read them, and to delete old ones you have dealt with:

```sh
sudo docker compose exec app node server/reports.mjs
sudo docker compose exec app node server/reports.mjs --since 2026-12-01 --course de-it
sudo docker compose exec -T app node server/reports.mjs --csv > reports.csv
sudo docker compose exec app node server/reports.mjs --delete-before 2026-12-01
```

See [server/README.md](../server/README.md#reading-reports) for all options.

### What is stored and for how long

- **Accounts:** username, password hash, the learning progress, the public name, avatar and scores, follows and cheers, and when the account was created and last used. They stay until the learner deletes the account in the app or you delete it with `accounts.mjs`.
- **Sessions:** a digest of each sign-in token, for 30 days, at most 20 per account.
- **Reports:** the exercise, the answer and the comment, linked to the account if one was signed in. They stay until you delete them with `--delete-before`, their account is deleted, or 50 000 newer reports push them out.
- **Reminders:** the push address of the browser, the time, time zone and language. They go when the learner turns reminders off, the browser's push service reports the address as gone or rejects it for three days, or the linked account is deleted.
- **Backups** contain everything above as it was on that day, including accounts deleted later. With the schedule above they are deleted after 14 days; copies you made elsewhere stay until you delete them.
- **Logs** contain no personal data from Parlino; Caddy's log may contain visitors' IP addresses and is rotated by Docker.

### Stop, start, remove

```sh
sudo docker compose stop          # stop both containers
sudo docker compose start         # start them again
sudo docker compose down          # remove the containers; the data volumes stay
```

`sudo docker compose down -v` also **deletes all data and certificates**. Only use it to remove Parlino completely, after a backup.

## Troubleshooting

- **The browser shows a certificate error, or Caddy's log mentions a failed challenge.** The domain does not point to this server yet, a firewall blocks port 80 or 443, or an `AAAA` record points elsewhere. Fix it, then run `sudo docker compose restart caddy`. Avoid restarting again and again: the certificate authority limits failed attempts.
- **`could not find an available, non-overlapping IPv6 address pool`.** Docker is older than version 27. Update it with the install script from step 3. If you cannot, delete the `networks:` section at the end of `compose.yaml` and do not publish an `AAAA` record.
- **`502 Bad Gateway`.** The app is starting or has stopped. Check `sudo docker compose ps` and `sudo docker compose logs app`.
- **The build stops with `Killed` or exit code 137.** The server ran out of memory; add swap as in step 3.
- **`port is already allocated` for 80 or 443.** Another web server, such as Apache or nginx, is running. Stop it, e.g. `sudo systemctl disable --now apache2`, or run Parlino on a separate server.
- **Signing in fails with "Requests from other websites are not allowed"** (or the German or Italian version). Open the app at exactly `https://` plus `DOMAIN`. If you put another proxy or CDN in front of Caddy, it must keep the original `Host` header and talk HTTPS to Caddy.
- **Learners are signed out after an update.** This happens once when updating from a version before the `__Host-` session cookie. They sign in again.
- **"Too many requests" for many people at once.** Everyone behind one network address, such as a school, shares the limits. Behind a CDN, see below.
- **Reminders do not arrive.** Check `VAPID_SUBJECT`, look for `failed` in the app log and make sure the server can open outgoing HTTPS connections. Browsers only deliver reminders after the learner allowed notifications.

## Behind a CDN

Only if you need a CDN that proxies the traffic (for example Cloudflare with the orange cloud): tell Caddy which addresses belong to the CDN, so that it trusts their `X-Forwarded-For`, and tell Parlino that two proxies add an address. Put the CDN's published IP ranges at the top of the `Caddyfile`:

```
{
	servers {
		trusted_proxies static 173.245.48.0/20 2400:cb00::/32
	}
}
```

The two ranges are only examples; list all of your CDN's ranges and keep them up to date. Then add `TRUST_PROXY=2` to `.env` and run `sudo docker compose up -d`. Without both steps, every visitor shares the rate limits of the CDN's addresses.

## How it is set up

- [`compose.yaml`](compose.yaml) builds the image from the [`Dockerfile`](../Dockerfile) in the project root (Node.js 24 on Debian). The app runs as an unprivileged user with `SECURE_COOKIES=1` (the browser uses HTTPS) and `TRUST_PROXY=1` (rate limits use the client address that Caddy adds to `X-Forwarded-For`). Its port is not published, so nobody can bypass Caddy. Its file system is read-only except for the data volume and `/tmp`, it has no Linux capabilities and cannot gain privileges. Docker's network has IPv6 enabled so that IPv6 visitors keep their own address.
- [`Caddyfile`](Caddyfile) serves `DOMAIN`, redirects HTTP to HTTPS, tells browsers to keep using HTTPS for a year (HSTS), compresses responses and forwards everything to the app with the original `Host` header.
- Volumes: `parlino_app-data` holds the database (`/app/data` in the container), `parlino_caddy-data` and `parlino_caddy-config` hold certificates and Caddy's state. `sudo docker volume ls` lists them.
