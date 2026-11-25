# Security QA Lab

Demo lab for the talk **"Beyond Functional Testing: Bringing Security into the QA Pipeline"**.

Runs [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/) (a deliberately vulnerable app) alongside [ZAP](https://www.zaproxy.org/) as a passive scanning proxy. The Playwright tests serve as both functional checks and security regression tests. Trivy is included for image-level CVE detection.

> **Apple Silicon (M1/M2/M4):** all images have `arm64` builds and run natively.

---

## Prerequisites

| Tool | Version |
|---|---|
| Docker Desktop | 4.x+ (Compose v2 required) |
| Node.js | 20.x — only needed if running tests outside Docker |
| pnpm | 9.x — only needed if running tests outside Docker |

---

## Repo layout

```
browserstack-sec-qa-lab/
├── docker-compose.yml      # all services: app, proxy, tests, scan
├── zap-work/               # ZAP scan reports land here
└── tests/
    ├── package.json
    ├── playwright.config.ts
    ├── security.spec.ts
    └── tsconfig.json
```

---

## Setup

### 1. Pull images

```bash
docker compose pull
docker pull aquasec/trivy:latest
```

### 2. Prepare the ZAP working directory

```bash
mkdir -p zap-work && chmod 777 zap-work
```

### 3. Start the lab

```bash
docker compose up -d app proxy
```

The app is at [http://localhost:3000](http://localhost:3000). ZAP proxy listens at `http://localhost:8090`.

Both ports bind to `127.0.0.1` only — nothing is reachable from outside your machine.

### 4. Install test dependencies

```bash
docker compose run --rm tests npm install
```

Run this once. Subsequent runs use the cached modules in `tests/node_modules`.

---

## Running the tests

### Security spec

```bash
docker compose run --rm tests npm run test:sec
```

Both tests fail against an unpatched Juice Shop — that's intentional. A failing test is a reproducible finding.

### Full suite through ZAP (passive scanning)

```bash
docker compose run --rm tests npm test
```

Traffic is routed through ZAP automatically via the `ZAP_PROXY` environment variable. Captured traffic is available via the ZAP API at `http://localhost:8090`.

---

## Passive baseline scan

Runs ZAP's spider and passive scanner directly against the app. Takes about 2 minutes.

```bash
docker run --rm --network secqa-lab_lab \
  -v "$(pwd)/zap-work:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://app:3000 -j -m 2 -r baseline.html
```

The report is written to `zap-work/baseline.html`. `-j` enables the AJAX spider for Juice Shop's Angular frontend; `-m 2` caps the spider at 2 minutes.

---

## Trivy: CVE scan

Scans the pinned Juice Shop image for `HIGH` and `CRITICAL` CVEs. Juice Shop ships with intentionally vulnerable dependencies, so this produces real output.

```bash
docker compose run --rm scan
```

To run directly without Compose:

```bash
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
  aquasec/trivy image \
  --severity HIGH,CRITICAL \
  bkimminich/juice-shop@sha256:adaf6a6ca50f772dff7d2fe56972c659e81a61e0dbbe607c2b39fefd436e6153
```

---

## Reset between runs

Juice Shop holds state in memory. Restarting the container returns it to a clean slate:

```bash
docker compose restart app
```

---

## Teardown

```bash
docker compose down
```

---

## Ethics

Only test systems you own or have explicit written permission to test. This lab is self-contained and isolated to your machine for that reason.
