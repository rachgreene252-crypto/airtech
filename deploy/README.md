# Deploying the Airtech website (VPS)

Production runs on an Ubuntu 24.04 VPS (2 vCPU, 4 GB) at `103.233.58.136`:
nginx in front, Next.js (`next start`) behind it on `127.0.0.1:3000`, run by
the `airtech` user as a systemd **user** service. No root is needed to deploy.

```
/srv/airtech/
  repo/                 git clone of this repository (fetch only)
  releases/<time>-<sha> one folder per deployed version (last 3 kept)
  current -> releases/… the live version
  shared/airtech.env    settings (site URL, SMTP, webhook), mode 600
  shared/enquiries/     every enquiry received, JSON + attachments, by month
```

## Deploy a new version

**Automatic:** merge or push to `main` on GitHub. The server checks GitHub
every 2 minutes (`airtech-autodeploy.timer`) and deploys any new commit, so
it is live about 5 minutes after the push. GitHub holds no key or password
for the server: the server only pulls from the public repository. A commit
that fails to build is skipped (the live version stays up) until a newer
commit lands on `main`.

```bash
ssh airtech-vps 'journalctl --user -u airtech-autodeploy -n 50 --no-pager'  # what it did
ssh airtech-vps 'cat /srv/airtech/current/REVISION'                         # live commit
ssh airtech-vps 'systemctl --user stop airtech-autodeploy.timer'            # pause
ssh airtech-vps 'systemctl --user start airtech-autodeploy.timer'           # resume
```

**By hand** (for example to try a branch: pause the timer first, or it puts
`main` back within minutes):

```bash
ssh airtech-vps 'bash /srv/airtech/repo/deploy/deploy.sh'          # latest main
ssh airtech-vps 'bash /srv/airtech/repo/deploy/deploy.sh <branch>' # anything else
```

Either way it builds next to the live version, switches over, checks the
site answers and rolls back on its own if it doesn't. Only one deploy runs
at a time. Takes about 3–5 minutes.

Pushing to `main` also deploys the Vercel copy (airtech-three.vercel.app).

## Change settings (email for enquiries, etc.)

```bash
ssh airtech-vps
nano /srv/airtech/shared/airtech.env
systemctl --user restart airtech      # NEXT_PUBLIC_* changes need deploy.sh instead
```

## Read enquiries saved on the server

```bash
ssh airtech-vps 'ls -R /srv/airtech/shared/enquiries | tail -20'
```

## Logs and status

```bash
ssh airtech-vps 'systemctl --user status airtech'
ssh airtech-vps 'journalctl --user -u airtech -n 100 --no-pager'
ssh airtech-vps 'sudo tail -f /var/log/nginx/error.log'
```

## First-time setup (already done once; kept for rebuilding the server)

1. Copy an SSH key: `ssh-copy-id -i ~/.ssh/id_ed25519_airtech_vps.pub airtech@103.233.58.136`
2. Upload this folder: `scp -r deploy airtech-vps:~/airtech-deploy`
3. As root: `ssh -t airtech-vps 'sudo bash ~/airtech-deploy/server-setup.sh'`
   (nginx, Node.js, firewall, fail2ban, swap, HTTPS timer)
4. As the deploy user: `ssh airtech-vps 'bash ~/airtech-deploy/bootstrap.sh'`
   (first deploy, the website service and the auto-deploy timer)

## Domain and HTTPS

DNS for `airtech.com.np` is at AccessWorld. Two **A** records point to the
server; mail records (MX) stay as they are:

| Name | Type | Value |
|---|---|---|
| `@` (airtech.com.np) | A | `103.233.58.136` |
| `www` | A | `103.233.58.136` |

The `airtech-https.timer` checks every 5 minutes. Once both names resolve to
the server it gets a Let's Encrypt certificate, switches nginx to
`https://www.airtech.com.np` (apex and http redirect there) and switches
itself off. Renewal is automatic. To check: `sudo systemctl status airtech-https`
and `sudo journalctl -u airtech-https -n 20`.
