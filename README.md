# Shree° — Sriram Kumar Portfolio

Personal portfolio website for **Sriram Kumar (Shree)** — a first-year B.E. student building C and responsive front-end web software, deploying quantized local LLMs (`Llama`, `Qwen`), managing multi-OS Linux setups, and creating photography & graphic design.

## Features

- **Editorial Hero Stage**: High-contrast serif display typography (`Instrument Serif`) paired with `Plus Jakarta Sans` and `JetBrains Mono`, rotating circular stamp, curved hairline connectors, and orbiting frosted-glass cards around a transparent cutout portrait.
- **Interactive Navigation**: Sticky frosted pill navbar with IntersectionObserver scrollspy and a responsive mobile navigation drawer.
- **Project Filtering**: Filter cards across **All**, **AI**, **Web**, **Systems**, and **Design**.
- **Resume & Direct Links**: Bundled resume PDF viewer/download, one-click email copy with toast feedback, LinkedIn, Code Galatta leaderboard, and Photography Google Drive links.
- **Zero-Build Static Stack**: Built purely with semantic HTML5, modern CSS3, and vanilla JavaScript.

## Sections

1. **Hero** — Introduction, resume & project CTAs, and orbiting skill highlights.
2. **About** — Profile summary and key highlights (`Rank #1`, `Multi-OS`, `Llama · Qwen`).
3. **Projects** — *Velora — AI-Powered Online Compiler*, *Local LLM Deployment & Prototyping*, *Responsive Static Websites*, *Multi-OS Workstation Setup*, and *Digital Graphic Design*.
4. **Skills** — Organized into *Development & Local AI*, *Systems & Environments*, and *Photography & Visual Media*.
5. **Education & Recognition** — V.S.B. Engineering College (`2026 – 2030 Expected`), GHSS Veeranam (`2026`), Code Galatta Rank #1, and Salem Youth Team Social Welfare Trust volunteering.
6. **Contact** — Copyable email, phone, location, LinkedIn, and Photography Drive links.

## Project Structure

```text
.
├── index.html                    # Main portfolio page
├── styles.css                    # Editorial styling, glassmorphism, and responsive layout
├── script.js                     # Scrollspy, project filters, parallax, and copy toast
├── firebase.json                 # Firebase Hosting static configuration
├── README.md                     # Project documentation
└── assets/
    ├── portrait.png              # Transparent portrait cutout
    └── Sriram_Kumar_Resume.pdf   # Resume PDF
```

## Run Locally

Open `index.html` directly in your browser, or start a local static server from the project root:

```bash
python3 -m http.server 4173
```

Then visit `http://127.0.0.1:4173/`.

## Deploy to Firebase Hosting

`firebase.json` is already configured with `"public": "."`, `"cleanUrls": true`, and `"trailingSlash": false`.

1. Ensure Node.js `>= 20` (or the standalone `firebase` CLI) is installed.
2. Authenticate and select your Firebase project:

   ```bash
   npx -y firebase-tools@latest login
   npx -y firebase-tools@latest use <YOUR_PROJECT_ID>
   ```

3. Deploy:

   ```bash
   npx -y firebase-tools@latest deploy --only hosting
   ```

## Contact

- **Email**: [shree.prof.oz@gmail.com](mailto:shree.prof.oz@gmail.com)
- **LinkedIn**: [Sriram Kumar](https://www.linkedin.com/in/sriram-kumar-1178a7454)
- **Photography**: [Google Drive Portfolio](https://drive.google.com/drive/folders/1f76damDniBpVZ0_JMSHFYYdFNjEIVTsL?usp=sharing)
- **Location**: Salem, Tamil Nadu
